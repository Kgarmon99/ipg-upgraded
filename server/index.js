require('dotenv').config();

const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const Stripe = require('stripe');
const { v4: uuidv4 } = require('uuid');

const { db, now } = require('./db');
const { PACKS, FREE_SIGNUP_CREDITS } = require('./packs');
const auth = require('./auth');
const { chatCompletion } = require('./llm');

const PORT = Number(process.env.PORT || 8787);
const APP_URL = (process.env.APP_URL || `http://127.0.0.1:${PORT}`).replace(/\/$/, '');
const SESSION_COOKIE = 'ipg_session';
const isProd = process.env.NODE_ENV === 'production';

const stripeSecret = process.env.STRIPE_SECRET_KEY || '';
const stripe = stripeSecret ? new Stripe(stripeSecret) : null;

const app = express();
app.set('trust proxy', 1);

app.use(cors({
  origin: true,
  credentials: true,
}));

// Stripe webhook needs raw body — mount before json parser
app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  if (!stripe) return res.status(503).send('Stripe not configured');
  const sig = req.headers['stripe-signature'];
  let event;
  try {
    if (process.env.STRIPE_WEBHOOK_SECRET) {
      event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    } else if (process.env.DEMO_MODE === '1') {
      event = JSON.parse(req.body.toString('utf8'));
    } else {
      return res.status(400).send('Webhook secret missing');
    }
  } catch (err) {
    console.error('Webhook signature error', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    if (event.type === 'checkout.session.completed') {
      await fulfillCheckout(event.data.object);
    }
  } catch (err) {
    console.error('Fulfillment error', err);
    return res.status(500).json({ error: 'fulfillment_failed' });
  }
  res.json({ received: true });
});

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

function setSessionCookie(res, token, expiresAt) {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    expires: new Date(expiresAt),
  });
}

function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE, { path: '/' });
}

function sendError(res, err) {
  const status = err.status || 500;
  res.status(status).json({
    error: err.message || 'Server error',
    code: err.code || undefined,
  });
}

async function ensureStripeCustomer(user) {
  if (!stripe) return null;
  if (user.stripe_customer_id) return user.stripe_customer_id;
  const customer = await stripe.customers.create({
    email: user.email,
    name: user.name || undefined,
    metadata: { userId: user.id },
  });
  auth.setStripeCustomer(user.id, customer.id);
  return customer.id;
}

async function fulfillCheckout(session) {
  const existing = db.prepare('SELECT id, status FROM orders WHERE stripe_session_id = ?').get(session.id);
  if (existing && existing.status === 'paid') return;

  const userId = session.metadata?.userId;
  const packId = session.metadata?.packId;
  const credits = Number(session.metadata?.credits || 0);
  if (!userId || !packId || !credits) {
    console.warn('Checkout missing metadata', session.id);
    return;
  }

  const amount = session.amount_total || 0;
  if (existing) {
    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run('paid', existing.id);
  } else {
    db.prepare(`
      INSERT INTO orders (id, user_id, stripe_session_id, pack_id, credits, amount_cents, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 'paid', ?)
    `).run(uuidv4(), userId, session.id, packId, credits, amount, now());
  }

  auth.addCredits(userId, credits, 'purchase', {
    packId,
    stripeSessionId: session.id,
  });
}

// —— Auth ——
app.post('/api/auth/signup', (req, res) => {
  try {
    const result = auth.signup(req.body || {});
    setSessionCookie(res, result.session.token, result.session.expiresAt);
    res.json({
      user: result.user,
      freeCredits: FREE_SIGNUP_CREDITS,
    });
  } catch (err) {
    sendError(res, err);
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const result = auth.login(req.body || {});
    setSessionCookie(res, result.session.token, result.session.expiresAt);
    res.json({ user: result.user });
  } catch (err) {
    sendError(res, err);
  }
});

app.post('/api/auth/logout', (req, res) => {
  auth.destroySession(req.cookies?.[SESSION_COOKIE]);
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/me', (req, res) => {
  const user = auth.getUserBySession(req.cookies?.[SESSION_COOKIE]);
  res.json({
    user: auth.publicUser(user),
    product: {
      packs: Object.values(PACKS),
      freeSignupCredits: FREE_SIGNUP_CREDITS,
      stripeConfigured: Boolean(stripe),
      llmConfigured: Boolean(process.env.OPENAI_API_KEY) || process.env.DEMO_MODE === '1',
      demoMode: process.env.DEMO_MODE === '1' || process.env.DEMO_MODE === 'true',
    },
  });
});

// —— Billing ——
app.get('/api/packs', (_req, res) => {
  res.json({ packs: Object.values(PACKS) });
});

app.post('/api/checkout', async (req, res) => {
  try {
    const user = auth.requireUser(req);
    const pack = PACKS[req.body?.packId];
    if (!pack) {
      const err = new Error('Unknown pack.');
      err.status = 400;
      throw err;
    }
    if (!stripe) {
      if (process.env.DEMO_MODE === '1' || process.env.DEMO_MODE === 'true') {
        auth.addCredits(user.id, pack.credits, 'demo_purchase', { packId: pack.id });
        const updated = auth.getUserBySession(req.cookies[SESSION_COOKIE]);
        return res.json({
          demo: true,
          credits: updated.credits,
          message: `Demo mode: added ${pack.credits} credits.`,
        });
      }
      const err = new Error('Payments are not configured. Add STRIPE_SECRET_KEY.');
      err.status = 503;
      throw err;
    }

    const customerId = await ensureStripeCustomer(user);
    const orderId = uuidv4();
    db.prepare(`
      INSERT INTO orders (id, user_id, stripe_session_id, pack_id, credits, amount_cents, status, created_at)
      VALUES (?, ?, NULL, ?, ?, ?, 'pending', ?)
    `).run(orderId, user.id, pack.id, pack.credits, pack.amountCents, now());

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer: customerId,
      client_reference_id: user.id,
      success_url: `${APP_URL}/?paid=1&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${APP_URL}/?canceled=1`,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'usd',
            unit_amount: pack.amountCents,
            product_data: {
              name: pack.name,
              description: pack.description,
            },
          },
        },
      ],
      metadata: {
        userId: user.id,
        packId: pack.id,
        credits: String(pack.credits),
        orderId,
      },
      payment_intent_data: {
        metadata: {
          userId: user.id,
          packId: pack.id,
          credits: String(pack.credits),
        },
      },
    });

    db.prepare('UPDATE orders SET stripe_session_id = ? WHERE id = ?').run(session.id, orderId);
    res.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    sendError(res, err);
  }
});

app.get('/api/checkout/confirm', async (req, res) => {
  try {
    const user = auth.requireUser(req);
    const sessionId = req.query.session_id;
    if (!sessionId || !stripe) {
      return res.json({ user: auth.publicUser(user) });
    }
    const session = await stripe.checkout.sessions.retrieve(String(sessionId));
    if (session.payment_status === 'paid' && session.metadata?.userId === user.id) {
      await fulfillCheckout(session);
    }
    const fresh = auth.getUserBySession(req.cookies[SESSION_COOKIE]);
    res.json({ user: auth.publicUser(fresh), paid: session.payment_status === 'paid' });
  } catch (err) {
    sendError(res, err);
  }
});

// —— Live LLM (metered) ——
app.post('/api/live/chat', async (req, res) => {
  try {
    const user = auth.requireUser(req);
    const messages = req.body?.messages;
    if (!Array.isArray(messages) || !messages.length) {
      const err = new Error('messages required');
      err.status = 400;
      throw err;
    }

    const remaining = auth.spendCredit(user.id, 'live_turn', {
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    });

    try {
      const reply = await chatCompletion({ messages });
      res.json({ reply, credits: remaining });
    } catch (llmErr) {
      // Refund the credit on provider failure
      auth.addCredits(user.id, 1, 'refund', { reason: 'llm_error' });
      throw llmErr;
    }
  } catch (err) {
    sendError(res, err);
  }
});

// Static product
const root = path.join(__dirname, '..');
app.use(express.static(root, {
  extensions: ['html'],
  setHeaders(res, filePath) {
    if (filePath.endsWith('.html') || filePath.endsWith('.js') || filePath.endsWith('.css')) {
      res.setHeader('Cache-Control', 'no-cache');
    }
  },
}));

app.get('/{*path}', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(root, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`iPG product server → ${APP_URL}`);
  console.log(`Stripe: ${stripe ? 'configured' : 'missing (DEMO_MODE can simulate packs)'}`);
  console.log(`LLM: ${process.env.OPENAI_API_KEY ? 'configured' : (process.env.DEMO_MODE === '1' ? 'demo replies' : 'missing')}`);
});
