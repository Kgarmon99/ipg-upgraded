const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { db, now } = require('./db');
const { FREE_SIGNUP_CREDITS } = require('./packs');

const SESSION_DAYS = 30;

function hashPassword(password) {
  return bcrypt.hashSync(password, 10);
}

function checkPassword(password, hash) {
  return bcrypt.compareSync(password, hash);
}

function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name || '',
    credits: row.credits,
  };
}

function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  db.prepare(
    'INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)'
  ).run(token, userId, expires);
  return { token, expiresAt: expires };
}

function destroySession(token) {
  if (!token) return;
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

function getUserBySession(token) {
  if (!token) return null;
  const row = db.prepare(`
    SELECT u.* FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token = ? AND s.expires_at > ?
  `).get(token, now());
  return row || null;
}

function signup({ email, password, name }) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean || !clean.includes('@')) {
    const err = new Error('Enter a valid email.');
    err.status = 400;
    throw err;
  }
  if (!password || String(password).length < 8) {
    const err = new Error('Password must be at least 8 characters.');
    err.status = 400;
    throw err;
  }
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(clean);
  if (existing) {
    const err = new Error('An account with that email already exists.');
    err.status = 409;
    throw err;
  }
  const id = uuidv4();
  const ts = now();
  db.prepare(`
    INSERT INTO users (id, email, password_hash, name, credits, free_credits_granted, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, 1, ?, ?)
  `).run(id, clean, hashPassword(password), (name || '').trim(), FREE_SIGNUP_CREDITS, ts, ts);

  db.prepare(`
    INSERT INTO usage_log (id, user_id, kind, credits, meta, created_at)
    VALUES (?, ?, 'signup_bonus', ?, ?, ?)
  `).run(uuidv4(), id, FREE_SIGNUP_CREDITS, JSON.stringify({ reason: 'welcome' }), ts);

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  const session = createSession(id);
  return { user: publicUser(user), session };
}

function login({ email, password }) {
  const clean = String(email || '').trim().toLowerCase();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(clean);
  if (!user || !checkPassword(password, user.password_hash)) {
    const err = new Error('Invalid email or password.');
    err.status = 401;
    throw err;
  }
  const session = createSession(user.id);
  return { user: publicUser(user), session };
}

function requireUser(req) {
  const token = req.cookies?.ipg_session || '';
  const user = getUserBySession(token);
  if (!user) {
    const err = new Error('Sign in to continue.');
    err.status = 401;
    throw err;
  }
  return user;
}

function addCredits(userId, credits, kind, meta = {}) {
  const ts = now();
  db.prepare('UPDATE users SET credits = credits + ?, updated_at = ? WHERE id = ?')
    .run(credits, ts, userId);
  db.prepare(`
    INSERT INTO usage_log (id, user_id, kind, credits, meta, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(uuidv4(), userId, kind, credits, JSON.stringify(meta), ts);
  return db.prepare('SELECT credits FROM users WHERE id = ?').get(userId).credits;
}

function spendCredit(userId, kind = 'live_turn', meta = {}) {
  const row = db.prepare('SELECT credits FROM users WHERE id = ?').get(userId);
  if (!row || row.credits < 1) {
    const err = new Error('Out of Live credits. Buy a pack to continue.');
    err.status = 402;
    err.code = 'INSUFFICIENT_CREDITS';
    throw err;
  }
  const ts = now();
  db.prepare('UPDATE users SET credits = credits - 1, updated_at = ? WHERE id = ?')
    .run(ts, userId);
  db.prepare(`
    INSERT INTO usage_log (id, user_id, kind, credits, meta, created_at)
    VALUES (?, ?, ?, -1, ?, ?)
  `).run(uuidv4(), userId, kind, JSON.stringify(meta), ts);
  return db.prepare('SELECT credits FROM users WHERE id = ?').get(userId).credits;
}

function setStripeCustomer(userId, customerId) {
  db.prepare('UPDATE users SET stripe_customer_id = ?, updated_at = ? WHERE id = ?')
    .run(customerId, now(), userId);
}

module.exports = {
  publicUser,
  createSession,
  destroySession,
  getUserBySession,
  signup,
  login,
  requireUser,
  addCredits,
  spendCredit,
  setStripeCustomer,
};
