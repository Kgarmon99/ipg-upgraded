/**
 * Product client — auth, credits, Stripe Checkout, account UI.
 */
(function (global) {
  const state = {
    user: null,
    product: null,
    ready: false,
  };

  async function api(path, options = {}) {
    const res = await fetch(path, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || res.statusText);
      err.status = res.status;
      err.code = data.code;
      throw err;
    }
    return data;
  }

  async function refresh() {
    const data = await api('/api/me');
    state.user = data.user;
    state.product = data.product;
    state.ready = true;
    renderAccountChrome();
    return state;
  }

  function renderAccountChrome() {
    const chip = document.getElementById('btnAccount');
    const creditsEl = document.getElementById('creditBalance');
    const label = document.getElementById('accountLabel');
    if (creditsEl) {
      creditsEl.textContent = state.user ? String(state.user.credits) : '—';
    }
    if (chip) {
      chip.classList.toggle('is-signed-in', !!state.user);
      chip.title = state.user ? state.user.email : 'Sign in';
    }
    if (label) {
      label.textContent = state.user ? 'Account' : 'Sign in';
    }
    const paywallCredits = document.getElementById('paywallCredits');
    if (paywallCredits && state.user) {
      paywallCredits.textContent = String(state.user.credits);
    }
  }

  function openAuth(mode = 'signup') {
    const modal = document.getElementById('modalAuth');
    if (!modal) return;
    const title = document.getElementById('modalAuthTitle');
    const submit = document.getElementById('btnAuthSubmit');
    const switchBtn = document.getElementById('btnAuthSwitch');
    const err = document.getElementById('authError');
    if (err) err.textContent = '';
    modal.dataset.mode = mode;
    if (title) title.textContent = mode === 'login' ? 'Welcome back' : 'Create your account';
    if (submit) submit.textContent = mode === 'login' ? 'Sign in' : 'Start free — 5 Live credits';
    if (switchBtn) {
      switchBtn.textContent = mode === 'login'
        ? 'Need an account? Sign up'
        : 'Already have an account? Sign in';
    }
    const nameField = document.getElementById('authNameWrap');
    if (nameField) nameField.classList.toggle('hidden', mode === 'login');
    modal.showModal();
  }

  function openPaywall(reason) {
    const modal = document.getElementById('modalPaywall');
    if (!modal) return;
    const note = document.getElementById('paywallNote');
    if (note) {
      note.textContent = reason || 'Live interviews use credits. Timed drills stay free.';
    }
    renderPacks();
    renderAccountChrome();
    modal.showModal();
  }

  function renderPacks() {
    const host = document.getElementById('packList');
    if (!host || !state.product) return;
    host.innerHTML = '';
    (state.product.packs || []).forEach((pack) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'pack-card';
      card.dataset.pack = pack.id;
      card.innerHTML = `
        <span class="pack-badge">${pack.badge || ''}</span>
        <strong class="pack-name">${pack.name}</strong>
        <span class="pack-price">$${(pack.amountCents / 100).toFixed(0)}</span>
        <span class="pack-desc">${pack.description}</span>
      `;
      card.addEventListener('click', () => buyPack(pack.id));
      host.appendChild(card);
    });
  }

  async function buyPack(packId) {
    if (!state.user) {
      openAuth('signup');
      return;
    }
    try {
      const data = await api('/api/checkout', {
        method: 'POST',
        body: JSON.stringify({ packId }),
      });
      if (data.demo) {
        await refresh();
        const modal = document.getElementById('modalPaywall');
        if (modal) modal.close();
        toast(data.message || 'Credits added.');
        return;
      }
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      toast(err.message);
    }
  }

  async function submitAuth() {
    const mode = document.getElementById('modalAuth')?.dataset.mode || 'signup';
    const email = document.getElementById('authEmail')?.value.trim();
    const password = document.getElementById('authPassword')?.value;
    const name = document.getElementById('authName')?.value.trim();
    const errEl = document.getElementById('authError');
    try {
      const path = mode === 'login' ? '/api/auth/login' : '/api/auth/signup';
      const data = await api(path, {
        method: 'POST',
        body: JSON.stringify({ email, password, name }),
      });
      state.user = data.user;
      renderAccountChrome();
      document.getElementById('modalAuth')?.close();
      if (mode === 'signup') {
        toast(`Welcome — ${data.freeCredits || 5} free Live credits unlocked.`);
        maybeStartFirstRun();
      }
    } catch (err) {
      if (errEl) errEl.textContent = err.message;
    }
  }

  async function logout() {
    await api('/api/auth/logout', { method: 'POST', body: '{}' });
    state.user = null;
    renderAccountChrome();
    toast('Signed out.');
  }

  function toast(msg) {
    const el = document.getElementById('productToast');
    if (!el) {
      console.log(msg);
      return;
    }
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add('hidden'), 2800);
  }

  function maybeStartFirstRun() {
    try {
      if (localStorage.getItem('ipg-first-run-done')) return;
    } catch (_) {}
    const gate = document.getElementById('firstRunGate');
    if (gate) gate.classList.remove('hidden');
  }

  function completeFirstRunBrief() {
    const oneLiner = document.getElementById('firstRunOneLiner')?.value.trim();
    const company = document.getElementById('firstRunCompany')?.value.trim();
    if (!oneLiner) {
      toast('One sentence about the company — that’s the whole ask.');
      return;
    }
    if (global.FounderKit) {
      FounderKit.saveProfile({ company, oneLiner, stage: 'building' });
    }
    try { localStorage.setItem('ipg-first-run-done', '1'); } catch (_) {}
    document.getElementById('firstRunGate')?.classList.add('hidden');
    if (typeof global.startFirstRunDrill === 'function') {
      global.startFirstRunDrill();
    }
  }

  async function init() {
    try {
      await refresh();
    } catch (_) {
      state.ready = true;
      state.product = {
        packs: [],
        stripeConfigured: false,
        llmConfigured: false,
      };
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('paid') && params.get('session_id') && state.user) {
      try {
        const data = await api(`/api/checkout/confirm?session_id=${encodeURIComponent(params.get('session_id'))}`);
        state.user = data.user;
        renderAccountChrome();
        toast('Payment received. Credits are ready.');
      } catch (_) {}
      history.replaceState({}, '', '/');
    } else if (params.get('canceled')) {
      toast('Checkout canceled.');
      history.replaceState({}, '', '/');
    }

    // First-run for anonymous users with no brief
    try {
      const profile = global.FounderKit ? FounderKit.loadProfile() : {};
      const done = localStorage.getItem('ipg-first-run-done');
      if (!done && !profile.oneLiner) {
        document.getElementById('firstRunGate')?.classList.remove('hidden');
      }
    } catch (_) {}

    document.getElementById('btnAccount')?.addEventListener('click', () => {
      if (state.user) document.getElementById('modalAccount')?.showModal();
      else openAuth('signup');
    });
    document.getElementById('btnAuthSubmit')?.addEventListener('click', submitAuth);
    document.getElementById('btnAuthSwitch')?.addEventListener('click', () => {
      const mode = document.getElementById('modalAuth')?.dataset.mode;
      openAuth(mode === 'login' ? 'signup' : 'login');
    });
    document.getElementById('btnAuthClose')?.addEventListener('click', () => {
      document.getElementById('modalAuth')?.close();
    });
    document.getElementById('btnBuyCredits')?.addEventListener('click', () => openPaywall());
    document.getElementById('btnPaywallClose')?.addEventListener('click', () => {
      document.getElementById('modalPaywall')?.close();
    });
    document.getElementById('btnAccountClose')?.addEventListener('click', () => {
      document.getElementById('modalAccount')?.close();
    });
    document.getElementById('btnLogout')?.addEventListener('click', async () => {
      await logout();
      document.getElementById('modalAccount')?.close();
    });
    document.getElementById('btnFirstRunGo')?.addEventListener('click', completeFirstRunBrief);
    document.getElementById('btnFirstRunSkip')?.addEventListener('click', () => {
      try { localStorage.setItem('ipg-first-run-done', '1'); } catch (_) {}
      document.getElementById('firstRunGate')?.classList.add('hidden');
    });
  }

  global.IpgProduct = {
    init,
    refresh,
    api,
    getUser: () => state.user,
    getProduct: () => state.product,
    openAuth,
    openPaywall,
    buyPack,
    toast,
    ensureLiveAccess: async () => {
      if (!state.user) {
        openAuth('signup');
        throw Object.assign(new Error('Sign in to use Live.'), { code: 'AUTH' });
      }
      if (state.user.credits < 1) {
        openPaywall('You’re out of Live credits.');
        throw Object.assign(new Error('Out of credits'), { code: 'INSUFFICIENT_CREDITS' });
      }
      return state.user;
    },
  };
})(window);
