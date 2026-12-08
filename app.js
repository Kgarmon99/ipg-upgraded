/**
 * iPG / iGT — Founder interview practice
 */

(function () {
  const STORAGE_KEY = 'ipg-upgraded-settings';
  const SHORTCUT_TIP_KEY = 'ipg-shortcut-tip-dismissed';
  const DEFAULT_TIMER = 20;
  const DEFAULT_COUNT = 10;
  const ONBOARD_KEY = 'igt-onboard-v1';
  const RING_CIRC = 263.89;
  const FOLLOW_UP_CHANCE = 0.25;

  let state = {
    coachId: 'ipg',
    queue: [],
    tips: [],
    timerDuration: DEFAULT_TIMER,
    timerId: null,
    currentTimer: 0,
    questionCount: 0,
    totalQuestions: 0,
    startTime: null,
    selectedCategories: Object.keys(QUESTION_CATEGORIES),
    strictMode: false,
    sessionCategories: [],
    mode: 'classic',
  };

  let liveSession = null;
  let dictCategory = 'all';

  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

  const screenSetup = $('#screenSetup');
  const screenInterview = $('#screenInterview');
  const screenLive = $('#screenLive');
  const screenDictionary = $('#screenDictionary');
  const screenEnd = $('#screenEnd');
  const categoryToggles = $('#categoryToggles');
  const questionText = $('#questionText');
  const categoryBadge = $('#categoryBadge');
  const tipText = $('#tipText');
  const timerEl = $('#timer');
  const timerWrap = $('#timerWrap');
  const timerRingFill = $('#timerRingFill');
  const pgWrap = $('#pgWrap');
  const questionProgress = $('#questionProgress');
  const progressBarFill = $('#progressBarFill');
  const progressBarLabel = $('#progressBarLabel');
  const hintWrap = $('#hintWrap');
  const hintToggle = $('#hintToggle');
  const hintContent = $('#hintContent');
  const sessionStats = $('#sessionStats');
  const modalSettings = $('#modalSettings');
  const bodyEl = document.getElementById('bodyEl');
  const countdownOverlay = $('#countdownOverlay');
  const countdownNumber = $('#countdownNumber');
  const followUpCard = $('#followUpCard');
  const followUpText = $('#followUpText');

  function getCoach() {
    return COACHES[state.coachId] || COACHES.ipg;
  }

  function syncSegmented(groupId, value) {
    const group = document.getElementById(groupId);
    if (!group) return;
    $$('.seg', group).forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.value === String(value));
    });
  }

  function wireSegmented(groupId) {
    const group = document.getElementById(groupId);
    if (!group) return;
    const selectId = group.dataset.for;
    const select = selectId ? document.getElementById(selectId) : null;
    group.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg');
      if (!btn || !group.contains(btn)) return;
      const value = btn.dataset.value;
      if (select) {
        select.value = value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
      syncSegmented(groupId, value);
    });
    if (select) syncSegmented(groupId, select.value);
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.timerDuration != null) {
        $('#timerDuration').value = saved.timerDuration;
        syncSegmented('timerSegmented', saved.timerDuration);
      }
      if (saved.questionCount != null) {
        $('#questionCount').value = saved.questionCount;
        syncSegmented('countSegmented', saved.questionCount);
      }
      if (Array.isArray(saved.selectedCategories) && saved.selectedCategories.length) {
        state.selectedCategories = saved.selectedCategories;
      }
      if (saved.strictMode != null) {
        state.strictMode = !!saved.strictMode;
        const cb = $('#strictMode');
        if (cb) cb.checked = state.strictMode;
      }
      if (saved.coachId === 'ipg' || saved.coachId === 'igt') state.coachId = saved.coachId;
    } catch (_) {}
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        timerDuration: $('#timerDuration').value,
        questionCount: $('#questionCount').value,
        selectedCategories: state.selectedCategories,
        strictMode: state.strictMode,
        coachId: state.coachId,
      }));
    } catch (_) {}
  }

  function applyCoach(coachId, { persist = true } = {}) {
    if (!COACHES[coachId]) return;
    state.coachId = coachId;
    const coach = getCoach();

    bodyEl.setAttribute('data-coach', coach.id);
    document.title = coach.title;

    const headerLogo = $('#headerLogo');
    if (headerLogo) {
      headerLogo.textContent = coach.brand;
      headerLogo.setAttribute('aria-label', coach.brand);
    }
    const brandMark = $('#brandMark');
    if (brandMark) brandMark.textContent = coach.brand;
    const setupTitle = $('#setupTitle');
    if (setupTitle && coach.headline) setupTitle.textContent = coach.headline;
    const setupLede = $('#setupLede');
    if (setupLede) setupLede.textContent = coach.lede;

    const failImage = $('#failImage');
    if (failImage) {
      failImage.src = coach.failImage;
      failImage.alt = coach.failAlt;
    }
    const failSub = $('#failSub');
    if (failSub) failSub.textContent = coach.failSub;
    const endKicker = $('#endKicker');
    if (endKicker) endKicker.textContent = coach.endKicker;
    const endMsg = $('#endMsg');
    if (endMsg) endMsg.textContent = coach.endMsg;
    const followUpKicker = $('#followUpKicker');
    if (followUpKicker) followUpKicker.textContent = coach.followUpKicker;
    const footerCopy = $('#footerCopy');
    if (footerCopy) footerCopy.innerHTML = coach.footerHtml;

    $$('.coach-switch-btn').forEach((btn) => {
      const active = btn.dataset.coach === coach.id;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    updateIgtLivePanel();
    renderFounderHome();
    if (persist) saveSettings();
  }

  function updateIgtLivePanel() {
    const panel = $('#igtLivePanel');
    const classic = $('#btnStartClassic');
    const startLabel = $('#btnStartLabel');
    const primaryLabel = $('#btnPrimaryLabel');
    const note = $('#liveReadyNote');
    const pathLive = $('#btnPathLive');
    const onboardLive = $('#onboardLive');
    const isIgt = state.coachId === 'igt';
    if (panel) panel.classList.toggle('hidden', !isIgt);
    if (classic) classic.classList.toggle('hidden', !isIgt);
    if (pathLive) pathLive.classList.toggle('hidden', !isIgt);
    if (onboardLive) {
      const item = onboardLive.closest('.onboard-item');
      if (item) item.classList.toggle('hidden', !isIgt);
    }
    if (startLabel) startLabel.textContent = 'Start with these settings';
    if (primaryLabel) primaryLabel.textContent = 'Start 10-min drill';
    if (isIgt && note) {
      const user = window.IpgProduct && IpgProduct.getUser();
      const product = window.IpgProduct && IpgProduct.getProduct();
      if (user) {
        note.textContent = user.credits > 0
          ? `${user.credits} Live credits ready. ${IgtLive.speechSupported() ? 'Mic on — tap Talk.' : 'Type answers if mic is unavailable.'}`
          : 'Out of Live credits — buy a pack to continue partner interviews.';
      } else if (product && product.llmConfigured) {
        note.textContent = 'Sign in for 5 free Live credits. Timed drills stay free forever.';
      } else {
        const cfg = window.IgtLive ? IgtLive.loadLlmSettings() : {};
        note.textContent = cfg.apiKey
          ? 'Personal API key detected in Settings (advanced).'
          : 'Sign in to unlock Live, or add a personal key in Settings.';
      }
    }
    renderOnboarding();
  }

  function loadOnboard() {
    try {
      return JSON.parse(localStorage.getItem(ONBOARD_KEY) || '{}');
    } catch (_) {
      return {};
    }
  }

  function saveOnboard(partial) {
    const next = { ...loadOnboard(), ...partial };
    localStorage.setItem(ONBOARD_KEY, JSON.stringify(next));
    renderOnboarding();
    return next;
  }

  function renderOnboarding() {
    const list = $('#onboardChecklist');
    if (!list) return;
    const flags = loadOnboard();
    const profile = window.FounderKit ? FounderKit.loadProfile() : {};
    const progress = window.FounderKit ? FounderKit.loadProgress() : { totalSessions: 0, liveSessions: 0 };
    const done = {
      brief: !!(flags.brief || profile.oneLiner),
      drill: !!(flags.drill || (progress.totalSessions > 0)),
      live: !!(flags.live || (progress.liveSessions > 0)),
    };
    list.querySelectorAll('.onboard-item').forEach((item) => {
      const step = item.dataset.step;
      item.classList.toggle('is-done', !!done[step]);
    });
    const allDone = done.brief && done.drill && (state.coachId !== 'igt' || done.live);
    list.classList.toggle('hidden', allDone);
  }

  function renderFounderHome() {
    if (!window.FounderKit) return;
    const profile = FounderKit.loadProfile();
    const progress = FounderKit.loadProgress();
    const summary = $('#briefSummary');
    if (summary) {
      if (profile.oneLiner || profile.company) {
        summary.textContent = [
          profile.company || 'Your company',
          profile.oneLiner || 'missing one-liner',
          profile.stage ? `· ${profile.stage}` : '',
        ].filter(Boolean).join(' — ');
      } else {
        summary.textContent = 'Add a one-liner so Live and tips get personal.';
      }
    }

    const scoreEl = $('#readinessScore');
    if (scoreEl) scoreEl.textContent = String(FounderKit.overallReadiness(progress));
    const nextEl = $('#readinessNext');
    if (nextEl) nextEl.textContent = FounderKit.nextActionCopy(progress);

    const bars = $('#readinessBars');
    if (bars) {
      bars.innerHTML = '';
      FounderKit.categoryReadiness(progress).forEach((row) => {
        const item = document.createElement('div');
        item.className = 'ready-row';
        item.innerHTML = `
          <div class="ready-meta"><span>${row.label}</span><strong>${row.score}</strong></div>
          <div class="ready-track"><div class="ready-fill" style="width:${row.score}%"></div></div>
        `;
        bars.appendChild(item);
      });
    }

    const weak = FounderKit.categoryReadiness(progress)[0];
    const weakDesc = $('#weakPathDesc');
    if (weakDesc) {
      weakDesc.textContent = weak
        ? `Softest now: ${weak.label} (${weak.score}/100).`
        : 'Targets your softest categories first.';
    }

    const memories = FounderKit.loadMemories();
    const vault = $('#memoryVault');
    const list = $('#homeMemoryList');
    if (vault && list) {
      if (memories.length) {
        vault.classList.remove('hidden');
        list.innerHTML = '';
        memories.slice(0, 4).forEach((m) => {
          const li = document.createElement('li');
          li.textContent = m.text;
          list.appendChild(li);
        });
      } else {
        vault.classList.add('hidden');
      }
    }

    renderQuestionOfTheDay();
  }

  function fillBriefForm() {
    if (!window.FounderKit) return;
    const profile = FounderKit.loadProfile();
    const stage = $('#founderStage');
    if (stage && !stage.options.length) {
      FounderKit.STAGES.forEach((s) => {
        const opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = s.label;
        stage.appendChild(opt);
      });
    }
    if ($('#founderCompany')) $('#founderCompany').value = profile.company || '';
    if ($('#founderOneLiner')) $('#founderOneLiner').value = profile.oneLiner || '';
    if ($('#founderTraction')) $('#founderTraction').value = profile.traction || '';
    if (stage) stage.value = profile.stage || 'building';
  }

  function saveBriefFromForm() {
    if (!window.FounderKit) return;
    const oneLiner = ($('#founderOneLiner') && $('#founderOneLiner').value.trim()) || '';
    FounderKit.saveProfile({
      company: ($('#founderCompany') && $('#founderCompany').value.trim()) || '',
      oneLiner,
      traction: ($('#founderTraction') && $('#founderTraction').value.trim()) || '',
      stage: ($('#founderStage') && $('#founderStage').value) || 'building',
    });
    if (oneLiner) saveOnboard({ brief: true });
    $('#briefForm').classList.add('hidden');
    renderFounderHome();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function linkifyDictionaryTerms(text) {
    if (!text || typeof FOUNDERS_DICTIONARY === 'undefined') return escapeHtml(text);
    const terms = FOUNDERS_DICTIONARY
      .map((t) => t.term)
      .sort((a, b) => b.length - a.length);
    let out = escapeHtml(text);
    terms.forEach((term) => {
      const re = new RegExp(`\\b(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})\\b`, 'gi');
      out = out.replace(re, '<button type="button" class="term-link" data-term="$1">$1</button>');
    });
    return out;
  }

  function showTermPopover(term, anchor) {
    const item = FOUNDERS_DICTIONARY.find((t) => t.term.toLowerCase() === String(term).toLowerCase());
    const pop = $('#termPopover');
    if (!item || !pop) return;
    $('#termPopoverTerm').textContent = item.term;
    const expand = $('#termPopoverExpand');
    if (item.expand) {
      expand.textContent = item.expand;
      expand.classList.remove('hidden');
    } else {
      expand.classList.add('hidden');
    }
    $('#termPopoverDef').textContent = item.def;
    pop.classList.remove('hidden');
    if (anchor) {
      const r = anchor.getBoundingClientRect();
      const top = Math.min(window.innerHeight - 180, r.bottom + 8);
      const left = Math.min(window.innerWidth - 300, Math.max(12, r.left));
      pop.style.top = `${top}px`;
      pop.style.left = `${left}px`;
    }
  }

  function hideTermPopover() {
    const pop = $('#termPopover');
    if (pop) pop.classList.add('hidden');
  }

  let revealTimerId = null;

  function setRevealAfter(on) {
    bodyEl.classList.toggle('reveal-help', !!on);
  }

  function scheduleRevealHelp(delayMs) {
    if (revealTimerId) clearTimeout(revealTimerId);
    setRevealAfter(false);
    revealTimerId = setTimeout(() => {
      setRevealAfter(true);
      revealTimerId = null;
    }, delayMs);
  }

  function enterInterviewFocus() {
    bodyEl.setAttribute('data-focus-mode', 'true');
    setRevealAfter(false);
  }

  function buildSessionSummaryText() {
    const coach = getCoach();
    const readiness = window.FounderKit ? FounderKit.overallReadiness(FounderKit.loadProgress()) : '—';
    const next = ($('#endNextAction') && $('#endNextAction').textContent) || '';
    const lines = [
      `${coach.brand} session summary`,
      `Mode: ${state.mode}`,
      `Questions: ${state.questionCount || state.totalQuestions || 0}`,
      `Readiness: ${readiness}/100`,
      next ? `Next: ${next}` : '',
    ].filter(Boolean);
    return lines.join('\n');
  }

  function setEndPrimaryAction() {
    const btn = $('#btnEndPrimary');
    if (!btn || !window.FounderKit) return;
    const progress = FounderKit.loadProgress();
    const weak = FounderKit.categoryReadiness(progress)[0];
    let action = 'home';
    let label = 'Back home';
    if (state.mode === 'classic' && state.coachId === 'igt' && progress.liveSessions < 1) {
      action = 'live';
      label = 'Try iGT Live next';
    } else if (weak && weak.score < 55) {
      action = 'weak';
      label = `Drill ${weak.label}`;
    } else if (state.mode === 'live') {
      action = 'classic';
      label = 'Run another timed drill';
    } else {
      action = 'classic';
      label = 'Practice again';
    }
    btn.dataset.action = action;
    btn.textContent = label;
  }

  function getSelectedCategoriesFromUI() {
    const checked = $$('input[name="category"]:checked').map((el) => el.value);
    return checked.length ? checked : Object.keys(QUESTION_CATEGORIES);
  }

  function buildCategoryToggles() {
    categoryToggles.innerHTML = '';
    for (const [key, meta] of Object.entries(QUESTION_CATEGORIES)) {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.name = 'category';
      input.value = key;
      input.checked = state.selectedCategories.includes(key);
      const span = document.createElement('span');
      span.textContent = meta.label;
      label.appendChild(input);
      label.appendChild(span);
      categoryToggles.appendChild(label);
    }
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function buildQuestionQueue(overrideCategories) {
    const cats = overrideCategories || getSelectedCategoriesFromUI();
    if (!cats.length) {
      $('#categoryError').classList.remove('hidden');
      return null;
    }
    $('#categoryError').classList.add('hidden');
    state.selectedCategories = cats;
    // reflect override in UI checkboxes
    $$('input[name="category"]').forEach((el) => {
      el.checked = cats.includes(el.value);
    });
    const countVal = $('#questionCount').value;
    const limit = countVal === '0' ? 999 : Math.max(1, parseInt(countVal, 10) || DEFAULT_COUNT);
    const filtered = QUESTIONS.filter((q) => cats.includes(q.category));
    return shuffle(filtered).slice(0, limit);
  }

  function updateProgressBar() {
    const total = state.totalQuestions || 1;
    const current = state.questionCount;
    const pct = Math.round((current / total) * 100);
    progressBarFill.style.width = pct + '%';
    progressBarLabel.textContent = `${current}/${total}`;
    if (current > 0) {
      progressBarFill.classList.remove('advance');
      progressBarFill.offsetHeight;
      progressBarFill.classList.add('advance');
      setTimeout(() => progressBarFill.classList.remove('advance'), 450);
    }
  }

  function updateTimerRing() {
    if (!timerRingFill || state.timerDuration <= 0) return;
    const ratio = Math.max(0, Math.min(1, state.currentTimer / state.timerDuration));
    timerRingFill.style.strokeDashoffset = String(RING_CIRC * (1 - ratio));
    timerWrap.classList.toggle('is-warning', state.currentTimer < 10 && state.currentTimer >= 5);
    timerWrap.classList.toggle('is-fail', state.currentTimer < 5);
  }

  function startSession(initialQueue) {
    state.mode = 'classic';
    if (!initialQueue) {
      const queue = buildQuestionQueue();
      if (!queue) return;
      state.queue = queue;
      state.strictMode = !!($('#strictMode') && $('#strictMode').checked);
    } else {
      state.queue = initialQueue.map((q) => ({ ...q }));
      state.strictMode = !!($('#strictMode') && $('#strictMode').checked);
    }
    state.sessionCategories = [...new Set(state.queue.map((q) => q.category))];
    state.timerDuration = parseInt($('#timerDuration').value, 10) || 0;
    state.tips = shuffle([...getCoach().tips]);
    state.totalQuestions = state.queue.length;
    state.questionCount = 0;
    state.startTime = Date.now();
    saveSettings();

    if (state.strictMode) bodyEl.classList.add('strict-mode');
    else bodyEl.classList.remove('strict-mode');

    stopLiveSession();
    hideAllScreens();
    screenInterview.classList.remove('hidden');
    $('#btnHome').classList.remove('hidden');
    followUpCard.classList.add('hidden');
    $('#endScorecard').classList.add('hidden');
    $('#endMemoryWrap').classList.add('hidden');
    enterInterviewFocus();

    countdownOverlay.classList.remove('hidden');
    const countdownPromptEl = $('#countdownPrompt');
    if (countdownPromptEl) countdownPromptEl.textContent = 'Breathe';
    countdownNumber.textContent = '';
    countdownNumber.classList.add('hidden');
    setTimeout(() => {
      if (countdownPromptEl) countdownPromptEl.textContent = '';
      countdownNumber.classList.remove('hidden');
      let step = 0;
      const steps = ['3', '2', '1', 'Go'];
      const tick = () => {
        countdownNumber.textContent = steps[step];
        countdownNumber.style.animation = 'none';
        countdownNumber.offsetHeight;
        countdownNumber.style.animation = '';
        step++;
        if (step >= steps.length) {
          setTimeout(() => {
            countdownOverlay.classList.add('hidden');
            startInterviewContent();
          }, 700);
          return;
        }
        setTimeout(tick, 900);
      };
      tick();
    }, 1100);
  }

  function startWeakSpotDrill() {
    if (!window.FounderKit) {
      startSession();
      return;
    }
    const weak = FounderKit.weakestCategories(2);
    $('#questionCount').value = '10';
    syncSegmented('countSegmented', '10');
    const queue = buildQuestionQueue(weak);
    if (!queue) return;
    startSession(queue);
  }

  function startInterviewContent() {
    pgWrap.classList.add('hidden');
    timerWrap.classList.toggle('hidden', state.timerDuration === 0);
    if (state.timerDuration > 0) {
      state.currentTimer = state.timerDuration;
      timerEl.textContent = String(state.currentTimer);
      timerEl.classList.remove('warning', 'fail');
      updateTimerRing();
      startTimerTick();
    }
    updateProgressBar();
    nextQuestion();
    questionText.focus({ preventScroll: true });
    if (!localStorage.getItem(SHORTCUT_TIP_KEY)) $('#shortcutTip').classList.remove('hidden');
    else $('#shortcutTip').classList.add('hidden');
  }

  function startQuickPractice() {
    const q = getQuestionOfTheDay();
    startSession([q]);
  }

  function nextQuestion() {
    pgWrap.classList.add('hidden');
    if (state.queue.length === 0) {
      endSession();
      return;
    }

    const item = state.queue.shift();
    state.questionCount++;

    const cat = QUESTION_CATEGORIES[item.category];
    categoryBadge.textContent = cat ? cat.label : item.category;
    categoryBadge.classList.remove('hidden');
    questionText.innerHTML = linkifyDictionaryTerms(item.text);
    questionText.classList.remove('question-new');
    questionText.offsetHeight;
    questionText.classList.add('question-new');
    setTimeout(() => questionText.classList.remove('question-new'), 500);
    questionProgress.textContent = `${state.questionCount}/${state.totalQuestions}`;
    updateProgressBar();
    scheduleRevealHelp(9000);

    const framework = $('#answerFramework');
    if (framework && window.FounderKit) {
      framework.textContent = FounderKit.frameworkFor(item.category);
    }

    if (item.hint) {
      hintWrap.classList.remove('hidden');
      hintContent.textContent = item.hint;
      hintContent.classList.add('hidden');
      hintToggle.setAttribute('aria-expanded', 'false');
    } else {
      hintWrap.classList.add('hidden');
    }

    if (state.tips.length) {
      const tip = state.tips.shift();
      state.tips.push(tip);
      tipText.innerHTML = linkifyDictionaryTerms(tip);
    }

    if (state.timerDuration > 0) {
      state.currentTimer = state.timerDuration;
      timerEl.textContent = String(state.currentTimer);
      timerEl.classList.remove('warning', 'fail');
      timerWrap.classList.remove('hidden');
      pgWrap.classList.add('hidden');
      updateTimerRing();
    }
  }

  function averageScores(scoreLog) {
    if (!scoreLog || !scoreLog.length) return null;
    const totals = { clarity: 0, specificity: 0, proof: 0, n: 0 };
    scoreLog.forEach((row) => {
      if (!row.scores) return;
      totals.clarity += Number(row.scores.clarity) || 0;
      totals.specificity += Number(row.scores.specificity) || 0;
      totals.proof += Number(row.scores.proof) || 0;
      totals.n += 1;
    });
    if (!totals.n) return null;
    return {
      clarity: (totals.clarity / totals.n).toFixed(1),
      specificity: (totals.specificity / totals.n).toFixed(1),
      proof: (totals.proof / totals.n).toFixed(1),
    };
  }

  function endSession() {
    if (state.timerId) {
      clearTimeout(state.timerId);
      state.timerId = null;
    }
    exitFocusMode();
    $('#btnHome').classList.add('hidden');
    screenInterview.classList.add('hidden');
    screenEnd.classList.remove('hidden');

    if (window.FounderKit) {
      FounderKit.recordSession({
        mode: 'classic',
        categories: state.sessionCategories,
        questionCount: state.questionCount,
      });
    }
    saveOnboard({ drill: true });
    if (revealTimerId) {
      clearTimeout(revealTimerId);
      revealTimerId = null;
    }
    setRevealAfter(false);

    const elapsed = state.startTime ? Math.round((Date.now() - state.startTime) / 1000) : 0;
    const mins = Math.floor(elapsed / 60);
    const secs = elapsed % 60;
    const timeLabel = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
    const readiness = window.FounderKit ? FounderKit.overallReadiness(FounderKit.loadProgress()) : '—';
    sessionStats.innerHTML = `
      <div class="stat"><span class="stat-value">${state.questionCount}</span><span class="stat-label">Questions</span></div>
      <div class="stat"><span class="stat-value">${timeLabel}</span><span class="stat-label">Total time</span></div>
      <div class="stat"><span class="stat-value">${readiness}</span><span class="stat-label">Readiness</span></div>
      <div class="stat"><span class="stat-value">${state.sessionCategories.length}</span><span class="stat-label">Topics hit</span></div>
    `;
    const next = $('#endNextAction');
    if (next && window.FounderKit) next.textContent = FounderKit.nextActionCopy(FounderKit.loadProgress());
    setEndPrimaryAction();
  }

  function startTimerTick() {
    if (state.timerId) clearTimeout(state.timerId);
    if (state.timerDuration === 0 || state.currentTimer <= 0) return;
    state.timerId = setTimeout(() => {
      state.currentTimer--;
      timerEl.textContent = String(state.currentTimer);
      timerEl.classList.remove('warning', 'fail');
      if (state.currentTimer < 10) timerEl.classList.add('warning');
      if (state.currentTimer < 5) {
        timerEl.classList.remove('warning');
        timerEl.classList.add('fail');
      }
      updateTimerRing();
      if (state.currentTimer <= 0) {
        timerWrap.classList.add('hidden');
        pgWrap.classList.remove('hidden');
        setRevealAfter(true);
        return;
      }
      startTimerTick();
    }, 1000);
  }

  function restartTimer() {
    if (state.strictMode || state.timerDuration === 0) return;
    pgWrap.classList.add('hidden');
    state.currentTimer = state.timerDuration;
    timerEl.textContent = String(state.currentTimer);
    timerEl.classList.remove('warning', 'fail', 'hidden');
    timerWrap.classList.remove('hidden');
    updateTimerRing();
    startTimerTick();
  }

  function appendTranscript({ role, text }) {
    const last = $('#liveLastLine');
    if (last && (role === 'igt' || role === 'system')) {
      last.textContent = text;
      last.classList.toggle('is-system', role === 'system');
    }
    const box = $('#liveTranscript');
    if (!box) return;
    const row = document.createElement('div');
    row.className = `live-line live-line-${role}`;
    const who = document.createElement('span');
    who.className = 'live-who';
    who.textContent = role === 'you' ? 'You' : role === 'igt' ? 'iGT' : 'Coach';
    const body = document.createElement('p');
    body.innerHTML = role === 'system' ? escapeHtml(text) : linkifyDictionaryTerms(text);
    row.appendChild(who);
    row.appendChild(body);
    box.appendChild(row);
    box.scrollTop = box.scrollHeight;
  }

  function renderMemoryList(el, memories) {
    if (!el) return;
    el.innerHTML = '';
    memories.forEach((m) => {
      const li = document.createElement('li');
      li.textContent = typeof m === 'string' ? m : m.text;
      el.appendChild(li);
    });
  }

  function setLiveStatus(status, detail) {
    const pill = $('#liveStatusPill');
    if (!pill) return;
    const labels = {
      idle: 'Idle',
      ready: 'Your turn — tap Talk',
      listening: detail ? `Listening… ${detail}` : 'Listening…',
      thinking: 'Thinking…',
      speaking: 'Speaking…',
      error: 'Check settings',
      done: 'Done',
    };
    pill.textContent = labels[status] || status;
    pill.dataset.status = status;
    const pulse = $('#livePulse');
    if (pulse) pulse.dataset.status = status;
    const mic = $('#btnLiveMic');
    if (mic) mic.classList.toggle('is-hot', status === 'listening');
  }

  function showLiveScores(entry) {
    const board = $('#liveScoreboard');
    if (!board || !entry || !entry.scores) return;
    board.classList.remove('hidden');
    $('#scoreClarity').textContent = entry.scores.clarity ?? '—';
    $('#scoreSpecificity').textContent = entry.scores.specificity ?? '—';
    $('#scoreProof').textContent = entry.scores.proof ?? '—';
  }

  function stopLiveSession() {
    if (liveSession) {
      liveSession.stop();
      liveSession = null;
    }
    if (window.IgtLive) IgtLive.stopSpeaking();
  }

  async function startLiveSession(overrideCategories) {
    if (!window.IgtLive) return;
    if (window.IpgProduct) {
      try {
        await IpgProduct.ensureLiveAccess();
      } catch (_) {
        return;
      }
    } else {
      const cfg = IgtLive.loadLlmSettings();
      if (!cfg.apiKey) {
        fillLlmSettingsForm();
        modalSettings.showModal();
        return;
      }
    }
    const queue = buildQuestionQueue(overrideCategories);
    if (!queue) return;

    state.mode = 'live';
    state.sessionCategories = [...new Set(queue.map((q) => q.category))];
    state.strictMode = !!($('#strictMode') && $('#strictMode').checked);
    state.totalQuestions = queue.length;
    state.questionCount = 0;
    state.startTime = Date.now();
    saveSettings();

    stopLiveSession();
    $('#liveTranscript').innerHTML = '';
    $('#endMemoryWrap').classList.add('hidden');
    $('#liveScoreboard').classList.add('hidden');
    $('#endScorecard').classList.add('hidden');
    if ($('#liveLastLine')) $('#liveLastLine').textContent = 'Listening for the first question…';

    hideAllScreens();
    screenLive.classList.remove('hidden');
    $('#btnHome').classList.remove('hidden');
    $('#liveProgress').textContent = `1 / ${queue.length}`;

    const founderBrief = window.FounderKit ? FounderKit.profilePromptBlock() : '';

    liveSession = IgtLive.createLiveSession({
      questions: queue,
      founderBrief,
      onStatus: setLiveStatus,
      onTranscript: appendTranscript,
      onMemory: () => {},
      onScore: (entry) => showLiveScores(entry),
      onDone: ({ memories, scoreLog }) => endLiveSession(memories || [], scoreLog || []),
    });

    const origNext = liveSession.nextQuestion.bind(liveSession);
    liveSession.nextQuestion = async () => {
      await origNext();
      if (liveSession) {
        $('#liveProgress').textContent = `${Math.min(liveSession.getIndex() + 1, liveSession.getTotal())} / ${liveSession.getTotal()}`;
      }
    };

    liveSession.askCurrent().then(() => {
      if (liveSession) {
        $('#liveProgress').textContent = `${liveSession.getIndex() + 1} / ${liveSession.getTotal()}`;
      }
    });
  }

  function endLiveSession(memories, scoreLog) {
    const cats = state.sessionCategories;
    const count = state.totalQuestions;
    stopLiveSession();
    screenLive.classList.add('hidden');
    screenEnd.classList.remove('hidden');
    $('#btnHome').classList.add('hidden');

    if (window.FounderKit) {
      FounderKit.recordSession({ mode: 'live', categories: cats, questionCount: count });
      if (memories && memories.length) FounderKit.addMemories(memories);
    }
    saveOnboard({ live: true, drill: true });

    const elapsed = state.startTime ? Math.round((Date.now() - state.startTime) / 1000) : 0;
    const mins = Math.floor(elapsed / 60);
    const secs = elapsed % 60;
    const timeLabel = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
    const readiness = window.FounderKit ? FounderKit.overallReadiness(FounderKit.loadProgress()) : '—';
    sessionStats.innerHTML = `
      <div class="stat"><span class="stat-value">Live</span><span class="stat-label">iGT · GBrain</span></div>
      <div class="stat"><span class="stat-value">${timeLabel}</span><span class="stat-label">Total time</span></div>
      <div class="stat"><span class="stat-value">${readiness}</span><span class="stat-label">Readiness</span></div>
      <div class="stat"><span class="stat-value">${(memories || []).length}</span><span class="stat-label">Memories</span></div>
    `;

    const avg = averageScores(scoreLog);
    if (avg) {
      $('#endScorecard').classList.remove('hidden');
      $('#endClarity').textContent = avg.clarity;
      $('#endSpecificity').textContent = avg.specificity;
      $('#endProof').textContent = avg.proof;
    }

    if (memories && memories.length) {
      $('#endMemoryWrap').classList.remove('hidden');
      renderMemoryList($('#endMemoryList'), memories);
    }
    const next = $('#endNextAction');
    if (next && window.FounderKit) next.textContent = FounderKit.nextActionCopy(FounderKit.loadProgress());
    setEndPrimaryAction();
  }

  function fillLlmSettingsForm() {
    if (!window.IgtLive) return;
    const cfg = IgtLive.loadLlmSettings();
    if ($('#llmApiKey')) $('#llmApiKey').value = cfg.apiKey;
    if ($('#llmBaseUrl')) $('#llmBaseUrl').value = cfg.baseUrl;
    if ($('#llmModel')) $('#llmModel').value = cfg.model;
    if ($('#llmVoiceOn')) $('#llmVoiceOn').checked = cfg.voiceOn;
  }

  function saveLlmSettingsFromForm() {
    if (!window.IgtLive) return;
    IgtLive.saveLlmSettings({
      apiKey: ($('#llmApiKey') && $('#llmApiKey').value.trim()) || '',
      baseUrl: ($('#llmBaseUrl') && $('#llmBaseUrl').value.trim()) || IgtLive.DEFAULT_BASE,
      model: ($('#llmModel') && $('#llmModel').value.trim()) || IgtLive.DEFAULT_MODEL,
      voiceOn: !!( $('#llmVoiceOn') && $('#llmVoiceOn').checked ),
    });
    const msg = $('#llmSavedMsg');
    if (msg) {
      msg.classList.remove('hidden');
      setTimeout(() => msg.classList.add('hidden'), 1400);
    }
    updateIgtLivePanel();
  }

  function hideAllScreens() {
    screenSetup.classList.add('hidden');
    screenInterview.classList.add('hidden');
    screenLive.classList.add('hidden');
    if (screenDictionary) screenDictionary.classList.add('hidden');
    screenEnd.classList.add('hidden');
  }

  function renderDictionary() {
    if (!screenDictionary || typeof searchDictionary !== 'function') return;
    const q = ($('#dictSearch') && $('#dictSearch').value) || '';
    const results = searchDictionary(q, dictCategory);
    const list = $('#dictList');
    const count = $('#dictCount');
    if (count) {
      count.textContent = `${results.length} term${results.length === 1 ? '' : 's'}`;
    }
    if (!list) return;
    list.innerHTML = '';
    if (!results.length) {
      const empty = document.createElement('p');
      empty.className = 'dict-empty';
      empty.textContent = 'No matches. Try another word or category.';
      list.appendChild(empty);
      return;
    }
    results.forEach((item) => {
      const article = document.createElement('article');
      article.className = 'dict-entry';
      article.innerHTML = `
        <div class="dict-entry-top">
          <h2 class="dict-term">${item.term}</h2>
          <span class="dict-cat">${item.category}</span>
        </div>
        ${item.expand ? `<p class="dict-expand">${item.expand}</p>` : ''}
        <p class="dict-def">${item.def}</p>
      `;
      list.appendChild(article);
    });
  }

  function buildDictionaryFilters() {
    const wrap = $('#dictFilters');
    if (!wrap || typeof DICTIONARY_CATEGORIES === 'undefined') return;
    wrap.innerHTML = '';
    DICTIONARY_CATEGORIES.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dict-filter' + (cat.id === dictCategory ? ' is-active' : '');
      btn.textContent = cat.label;
      btn.dataset.category = cat.id;
      btn.addEventListener('click', () => {
        dictCategory = cat.id;
        $$('.dict-filter', wrap).forEach((b) => b.classList.toggle('is-active', b.dataset.category === dictCategory));
        renderDictionary();
      });
      wrap.appendChild(btn);
    });
  }

  function openDictionary() {
    stopLiveSession();
    if (state.timerId) {
      clearTimeout(state.timerId);
      state.timerId = null;
    }
    exitFocusMode();
    followUpCard.classList.add('hidden');
    hideAllScreens();
    screenDictionary.classList.remove('hidden');
    $('#btnHome').classList.remove('hidden');
    buildDictionaryFilters();
    renderDictionary();
    const search = $('#dictSearch');
    if (search) {
      search.value = search.value || '';
      setTimeout(() => search.focus(), 50);
    }
  }

  function goToSetup() {
    if (state.timerId) {
      clearTimeout(state.timerId);
      state.timerId = null;
    }
    stopLiveSession();
    bodyEl.classList.remove('strict-mode');
    exitFocusMode();
    followUpCard.classList.add('hidden');
    $('#btnHome').classList.add('hidden');
    hideAllScreens();
    screenSetup.classList.remove('hidden');
    buildCategoryToggles();
    renderFounderHome();
    updateIgtLivePanel();
    renderOnboarding();
  }

  function toggleFocusMode() {
    const isFocus = bodyEl.getAttribute('data-focus-mode') === 'true';
    if (isFocus) exitFocusMode();
    else enterInterviewFocus();
  }

  function exitFocusMode() {
    bodyEl.removeAttribute('data-focus-mode');
    setRevealAfter(true);
    const btn = $('#btnFocus');
    if (btn) btn.textContent = 'Focus';
  }

  function startPrimaryDrill() {
    $('#questionCount').value = '10';
    syncSegmented('countSegmented', '10');
    startSession();
  }

  function startFirstRunDrill() {
    const cats = getSelectedCategoriesFromUI();
    $('#questionCount').value = '10';
    syncSegmented('countSegmented', '10');
    const queue = buildQuestionQueue(cats);
    if (!queue) return;
    startSession(queue.slice(0, 3));
  }
  window.startFirstRunDrill = startFirstRunDrill;

  function runEndPrimaryAction() {
    const btn = $('#btnEndPrimary');
    const action = btn && btn.dataset.action;
    if (action === 'live') startLiveSession();
    else if (action === 'weak') startWeakSpotDrill();
    else if (action === 'classic') startPrimaryDrill();
    else goToSetup();
  }

  async function copySessionSummary() {
    const text = buildSessionSummaryText();
    try {
      await navigator.clipboard.writeText(text);
      const btn = $('#btnCopySummary');
      if (btn) {
        const prev = btn.textContent;
        btn.textContent = 'Copied';
        setTimeout(() => { btn.textContent = prev; }, 1200);
      }
    } catch (_) {
      window.prompt('Copy summary:', text);
    }
  }

  function renderQuestionOfTheDay() {
    const el = $('#qotdQuestion');
    if (el) {
      const q = getQuestionOfTheDay();
      el.textContent = q.text;
      const fw = $('#qotdFramework');
      if (fw && window.FounderKit) fw.textContent = FounderKit.frameworkFor(q.category);
    }
    renderWordOfTheDay();
  }

  function renderWordOfTheDay() {
    if (typeof getWordOfTheDay !== 'function') return;
    const word = getWordOfTheDay();
    if (!word) return;
    const term = $('#wotdTerm');
    const expand = $('#wotdExpand');
    const def = $('#wotdDef');
    const cat = $('#wotdCat');
    if (term) term.textContent = word.term;
    if (expand) {
      if (word.expand) {
        expand.textContent = word.expand;
        expand.classList.remove('hidden');
      } else {
        expand.textContent = '';
        expand.classList.add('hidden');
      }
    }
    if (def) def.textContent = word.def;
    if (cat) cat.textContent = word.category;
  }

  function openWordOfTheDayInDictionary() {
    if (typeof getWordOfTheDay !== 'function') {
      openDictionary();
      return;
    }
    const word = getWordOfTheDay();
    openDictionary();
    const search = $('#dictSearch');
    if (search && word) {
      search.value = word.term;
      dictCategory = 'all';
      buildDictionaryFilters();
      renderDictionary();
    }
  }

  function toggleTheme() {
    const root = document.documentElement;
    const current = root.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('ipg-upgraded-theme', next); } catch (_) {}
  }

  function initTheme() {
    try {
      const theme = localStorage.getItem('ipg-upgraded-theme');
      document.documentElement.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
    } catch (_) {
      document.documentElement.setAttribute('data-theme', 'light');
    }
  }

  function tryNextQuestion() {
    if (!followUpCard.classList.contains('hidden')) return;
    if (Math.random() < FOLLOW_UP_CHANCE && state.queue.length > 0) {
      const pool = getCoach().followUps;
      followUpText.textContent = pool[Math.floor(Math.random() * pool.length)];
      followUpCard.classList.remove('hidden');
    } else {
      nextQuestion();
    }
  }

  function dismissFollowUpAndNext() {
    followUpCard.classList.add('hidden');
    nextQuestion();
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      if (bodyEl.getAttribute('data-focus-mode') === 'true') {
        exitFocusMode();
      } else if (!screenSetup.classList.contains('hidden')) {
        return;
      } else {
        goToSetup();
      }
      e.preventDefault();
      return;
    }
    if (!screenLive.classList.contains('hidden')) {
      if (e.key === 'Enter' && !e.shiftKey && document.activeElement === $('#liveTextInput')) {
        e.preventDefault();
        const text = ($('#liveTextInput').value || '').trim();
        if (text && liveSession) {
          $('#liveTextInput').value = '';
          liveSession.handleAnswer(text);
        }
      }
      return;
    }
    if (!screenInterview.classList.contains('hidden')) {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (!followUpCard.classList.contains('hidden')) dismissFollowUpAndNext();
        else tryNextQuestion();
      } else if (e.key === ' ') {
        e.preventDefault();
        if (!state.strictMode) restartTimer();
      }
    }
  }

  // Init
  loadSettings();
  initTheme();
  fillBriefForm();
  // Prefer 10-question default for clearer first-run CTA
  if (!$('#questionCount').value) {
    $('#questionCount').value = '10';
  }
  applyCoach(state.coachId, { persist: false });
  wireSegmented('timerSegmented');
  wireSegmented('countSegmented');
  buildCategoryToggles();
  renderOnboarding();
  if (state.strictMode) bodyEl.classList.add('strict-mode');

  $$('.coach-switch-btn').forEach((btn) => {
    btn.addEventListener('click', () => applyCoach(btn.dataset.coach));
  });

  $('#btnStart').addEventListener('click', () => startSession());
  const btnPrimaryStart = $('#btnPrimaryStart');
  if (btnPrimaryStart) btnPrimaryStart.addEventListener('click', startPrimaryDrill);
  const btnStartLive = $('#btnStartLive');
  if (btnStartLive) btnStartLive.addEventListener('click', () => startLiveSession());
  const btnStartClassic = $('#btnStartClassic');
  if (btnStartClassic) btnStartClassic.addEventListener('click', () => startSession());
  const btnPathLive = $('#btnPathLive');
  if (btnPathLive) btnPathLive.addEventListener('click', () => startLiveSession());
  const btnPathWeak = $('#btnPathWeak');
  if (btnPathWeak) btnPathWeak.addEventListener('click', startWeakSpotDrill);
  const btnPathDictionary = $('#btnPathDictionary');
  if (btnPathDictionary) btnPathDictionary.addEventListener('click', openDictionary);
  const btnDictionary = $('#btnDictionary');
  if (btnDictionary) btnDictionary.addEventListener('click', openDictionary);
  const btnOpenWotd = $('#btnOpenWotd');
  if (btnOpenWotd) btnOpenWotd.addEventListener('click', openWordOfTheDayInDictionary);
  const btnDrillWeakEnd = $('#btnDrillWeakEnd');
  if (btnDrillWeakEnd) btnDrillWeakEnd.addEventListener('click', startWeakSpotDrill);
  const btnEndPrimary = $('#btnEndPrimary');
  if (btnEndPrimary) btnEndPrimary.addEventListener('click', runEndPrimaryAction);
  const btnCopySummary = $('#btnCopySummary');
  if (btnCopySummary) btnCopySummary.addEventListener('click', copySessionSummary);
  const onboardBrief = $('#onboardBrief');
  if (onboardBrief) onboardBrief.addEventListener('click', () => {
    const prepare = $('#preparePanel');
    if (prepare) prepare.open = true;
    const form = $('#briefForm');
    if (form) {
      form.classList.remove('hidden');
      fillBriefForm();
    }
  });
  const onboardDrill = $('#onboardDrill');
  if (onboardDrill) onboardDrill.addEventListener('click', startPrimaryDrill);
  const onboardLive = $('#onboardLive');
  if (onboardLive) onboardLive.addEventListener('click', () => startLiveSession());
  const dictSearch = $('#dictSearch');
  if (dictSearch) {
    dictSearch.addEventListener('input', () => renderDictionary());
  }

  document.addEventListener('click', (e) => {
    const link = e.target.closest('.term-link');
    if (link) {
      e.preventDefault();
      showTermPopover(link.dataset.term || link.textContent, link);
      return;
    }
    if (!e.target.closest('#termPopover')) hideTermPopover();
  });
  const termClose = $('#termPopoverClose');
  if (termClose) termClose.addEventListener('click', hideTermPopover);

  $('#btnAgain').addEventListener('click', goToSetup);
  $('#btnHome').addEventListener('click', goToSetup);
  const btnQuick = $('#btnQuickPractice');
  if (btnQuick) btnQuick.addEventListener('click', startQuickPractice);
  const btnFocus = $('#btnFocus');
  if (btnFocus) btnFocus.addEventListener('click', toggleFocusMode);
  const btnFocusExit = $('#btnFocusExit');
  if (btnFocusExit) btnFocusExit.addEventListener('click', exitFocusMode);
  $('#btnRestartTimer').addEventListener('click', restartTimer);
  $('#btnResetTimer').addEventListener('click', restartTimer);
  $('#btnNextQuestion').addEventListener('click', tryNextQuestion);
  $('#btnFollowUpContinue').addEventListener('click', dismissFollowUpAndNext);
  $('#shortcutTipDismiss').addEventListener('click', () => {
    try { localStorage.setItem(SHORTCUT_TIP_KEY, '1'); } catch (_) {}
    $('#shortcutTip').classList.add('hidden');
  });
  categoryToggles.addEventListener('change', () => $('#categoryError').classList.add('hidden'));
  $('#btnSettings').addEventListener('click', () => {
    fillLlmSettingsForm();
    modalSettings.showModal();
  });
  $('#btnCloseSettings').addEventListener('click', () => modalSettings.close());
  const btnSaveLlm = $('#btnSaveLlm');
  if (btnSaveLlm) btnSaveLlm.addEventListener('click', saveLlmSettingsFromForm);

  const btnToggleBrief = $('#btnToggleBrief');
  if (btnToggleBrief) {
    btnToggleBrief.addEventListener('click', () => {
      const form = $('#briefForm');
      form.classList.toggle('hidden');
      if (!form.classList.contains('hidden')) fillBriefForm();
    });
  }
  const btnSaveBrief = $('#btnSaveBrief');
  if (btnSaveBrief) btnSaveBrief.addEventListener('click', saveBriefFromForm);

  const btnLiveMic = $('#btnLiveMic');
  if (btnLiveMic) {
    btnLiveMic.addEventListener('click', () => {
      if (!liveSession) return;
      if (liveSession.isListening()) liveSession.stopListening();
      else liveSession.startListening();
    });
  }
  const btnLiveSend = $('#btnLiveSend');
  if (btnLiveSend) {
    btnLiveSend.addEventListener('click', () => {
      const text = ($('#liveTextInput').value || '').trim();
      if (!text || !liveSession) return;
      $('#liveTextInput').value = '';
      liveSession.handleAnswer(text);
    });
  }
  const btnLiveNext = $('#btnLiveNext');
  if (btnLiveNext) btnLiveNext.addEventListener('click', () => liveSession && liveSession.nextQuestion());
  const btnLiveEnd = $('#btnLiveEnd');
  if (btnLiveEnd) {
    btnLiveEnd.addEventListener('click', () => {
      const memories = liveSession && liveSession.getMemories ? liveSession.getMemories() : [];
      const scoreLog = liveSession && liveSession.getScoreLog ? liveSession.getScoreLog() : [];
      endLiveSession(memories, scoreLog);
    });
  }

  $('#btnTheme').addEventListener('click', toggleTheme);
  document.addEventListener('keydown', onKeyDown);
  hintToggle.addEventListener('click', () => {
    const expanded = hintToggle.getAttribute('aria-expanded') === 'true';
    hintToggle.setAttribute('aria-expanded', !expanded);
    hintContent.classList.toggle('hidden', expanded);
  });
  modalSettings.addEventListener('click', (e) => {
    if (e.target === modalSettings) modalSettings.close();
  });
  if (window.speechSynthesis) {
    speechSynthesis.getVoices();
    speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices();
  }

  if (window.IpgProduct) {
    IpgProduct.init().then(() => updateIgtLivePanel()).catch(() => {});
  }
})();
