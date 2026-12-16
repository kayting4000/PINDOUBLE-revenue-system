const crypto = require('crypto');
const express = require('express');
const { promisify } = require('util');
const db = require('../db');
const asyncHandler = require('../async-handler');

const router = express.Router();
const scrypt = promisify(crypto.scrypt);
const SESSION_COOKIE = 'pindouble_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const PASSWORD_MIN_LENGTH = 12;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 5;
const loginAttempts = new Map();
const userColumns = ['user_id', 'email', 'full_name', 'role', 'is_active', 'created_at'];
const dummyHashPromise = hashPassword(crypto.randomBytes(32).toString('hex'));

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const derivedKey = await scrypt(password, salt, 64, {
    N: 16384,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  });
  return `scrypt$16384$8$1$${salt.toString('hex')}$${derivedKey.toString('hex')}`;
}

async function verifyPassword(password, encodedHash) {
  const [, n, r, p, saltHex, keyHex] = encodedHash.split('$');
  if (n !== '16384' || r !== '8' || p !== '1' || !saltHex || !keyHex) return false;
  const expected = Buffer.from(keyHex, 'hex');
  if (expected.length !== 64) return false;
  const actual = await scrypt(password, Buffer.from(saltHex, 'hex'), expected.length, {
    N: 16384,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  });
  return crypto.timingSafeEqual(actual, expected);
}

function sessionToken(req) {
  const cookie = req.headers.cookie || '';
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([A-Za-z0-9_-]+)`));
  return match ? match[1] : null;
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function setSessionCookie(res, token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=${SESSION_TTL_MS / 1000}${secure}`,
  );
}

function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0${secure}`,
  );
}

async function recordAudit({ userId = null, email = null, action, entityType, entityId = null, details = {}, ip = null }) {
  await db.run(
    `INSERT INTO Audit_Log (user_id, actor_email, action, entity_type, entity_id, details, ip_address, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [userId, email, action, entityType, entityId == null ? null : String(entityId), JSON.stringify(details), ip, new Date().toISOString()],
  );
  await db.persist();
}

async function bootstrapAdmin() {
  const existing = await db.get('SELECT COUNT(*) AS count FROM App_User', [], ['count']);
  if (existing.count > 0) return;

  const email = (process.env.PINDOUBLE_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.PINDOUBLE_ADMIN_PASSWORD || '';
  if (!email && !password) return;
  if (!email || !password) {
    throw new Error('Set both PINDOUBLE_ADMIN_EMAIL and PINDOUBLE_ADMIN_PASSWORD to bootstrap the first admin.');
  }
  if (!isValidEmail(email)) throw new Error('PINDOUBLE_ADMIN_EMAIL must be a valid email address.');
  if (password.length < PASSWORD_MIN_LENGTH) {
    throw new Error(`PINDOUBLE_ADMIN_PASSWORD must be at least ${PASSWORD_MIN_LENGTH} characters.`);
  }

  const passwordHash = await hashPassword(password);
  const now = new Date().toISOString();
  await db.run(
    `INSERT INTO App_User (email, full_name, password_hash, role, is_active, created_at, updated_at)
     VALUES (?, ?, ?, 'admin', 1, ?, ?)`,
    [email, process.env.PINDOUBLE_ADMIN_NAME || 'System Administrator', passwordHash, now, now],
  );
  const user = await db.get('SELECT user_id FROM App_User WHERE email = ?', [email], ['user_id']);
  await recordAudit({
    userId: user.user_id,
    email,
    action: 'admin.bootstrapped',
    entityType: 'user',
    entityId: user.user_id,
    details: { role: 'admin' },
  });
  console.log(`[ERP Auth] First administrator created for ${email}`);
}

async function authenticate(req, res, next) {
  try {
    const token = sessionToken(req);
    if (!token) return res.status(401).json({ error: 'Authentication required' });

    const session = await db.get(
      `SELECT u.user_id, u.email, u.full_name, u.role, u.is_active, s.expires_at
       FROM App_Session s
       JOIN App_User u ON u.user_id = s.user_id
       WHERE s.session_hash = ?`,
      [hashToken(token)],
      ['user_id', 'email', 'full_name', 'role', 'is_active', 'expires_at'],
    );

    if (!session || !session.is_active || session.expires_at <= new Date().toISOString()) {
      if (session) {
        await db.run('DELETE FROM App_Session WHERE session_hash = ?', [hashToken(token)]);
        await db.persist();
      }
      clearSessionCookie(res);
      return res.status(401).json({ error: 'Session expired; please sign in again' });
    }

    req.user = {
      user_id: session.user_id,
      email: session.email,
      full_name: session.full_name,
      role: session.role,
    };
    return next();
  } catch (error) {
    return next(error);
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission to access this resource' });
    }
    return next();
  };
}

function getAttemptState(key) {
  const now = Date.now();
  const state = loginAttempts.get(key);
  if (!state || now - state.windowStartedAt >= LOGIN_WINDOW_MS) {
    const fresh = { count: 0, windowStartedAt: now, lockedUntil: 0 };
    loginAttempts.set(key, fresh);
    return fresh;
  }
  return state;
}

router.post('/login', asyncHandler(async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!isValidEmail(email) || !password) {
    return res.status(400).json({ error: 'Enter a valid email and password' });
  }

  const attemptKey = `${req.ip || 'unknown'}:${email}`;
  const state = getAttemptState(attemptKey);
  if (state.lockedUntil > Date.now()) {
    res.setHeader('Retry-After', Math.ceil((state.lockedUntil - Date.now()) / 1000));
    return res.status(429).json({ error: 'Too many sign-in attempts. Try again in 15 minutes.' });
  }

  const user = await db.get(
    `SELECT user_id, email, full_name, role, password_hash, is_active
     FROM App_User WHERE email = ?`,
    [email],
    ['user_id', 'email', 'full_name', 'role', 'password_hash', 'is_active'],
  );
  const matches = await verifyPassword(password, user ? user.password_hash : await dummyHashPromise);
  if (!user || !user.is_active || !matches) {
    state.count += 1;
    if (state.count >= LOGIN_MAX_ATTEMPTS) state.lockedUntil = Date.now() + LOGIN_WINDOW_MS;
    await recordAudit({
      userId: user ? user.user_id : null,
      email,
      action: 'auth.login_failed',
      entityType: 'session',
      details: { reason: 'invalid_credentials' },
      ip: req.ip,
    });
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  loginAttempts.delete(attemptKey);
  const token = crypto.randomBytes(32).toString('base64url');
  const createdAt = new Date();
  const expiresAt = new Date(createdAt.getTime() + SESSION_TTL_MS);
  await db.run(
    'INSERT INTO App_Session (session_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
    [hashToken(token), user.user_id, expiresAt.toISOString(), createdAt.toISOString()],
  );
  await recordAudit({
    userId: user.user_id,
    email: user.email,
    action: 'auth.login_succeeded',
    entityType: 'session',
    details: {},
    ip: req.ip,
  });
  setSessionCookie(res, token);
  return res.json({
    user: {
      user_id: user.user_id,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
    },
  });
}));

router.get('/session', (req, res, next) => {
  if (!sessionToken(req)) return res.json({ user: null });
  return authenticate(req, res, next);
}, (req, res) => res.json({ user: req.user }));

router.post('/logout', asyncHandler(async (req, res) => {
  const token = sessionToken(req);
  if (token) {
    const session = await db.get(
      `SELECT u.user_id, u.email FROM App_Session s
       JOIN App_User u ON u.user_id = s.user_id WHERE s.session_hash = ?`,
      [hashToken(token)],
      ['user_id', 'email'],
    );
    await db.run('DELETE FROM App_Session WHERE session_hash = ?', [hashToken(token)]);
    if (session) {
      await recordAudit({
        userId: session.user_id,
        email: session.email,
        action: 'auth.logout',
        entityType: 'session',
        ip: req.ip,
      });
    } else {
      await db.persist();
    }
  }
  clearSessionCookie(res);
  return res.status(204).end();
}));

router.post('/password', authenticate, asyncHandler(async (req, res) => {
  const currentPassword = typeof req.body?.current_password === 'string' ? req.body.current_password : '';
  const newPassword = typeof req.body?.new_password === 'string' ? req.body.new_password : '';
  if (!currentPassword || newPassword.length < PASSWORD_MIN_LENGTH) {
    return res.status(400).json({ error: `Enter your current password and a new password of at least ${PASSWORD_MIN_LENGTH} characters` });
  }

  const account = await db.get(
    'SELECT password_hash FROM App_User WHERE user_id = ? AND is_active = 1',
    [req.user.user_id],
    ['password_hash'],
  );
  if (!account || !(await verifyPassword(currentPassword, account.password_hash))) {
    return res.status(401).json({ error: 'Current password is incorrect' });
  }
  if (await verifyPassword(newPassword, account.password_hash)) {
    return res.status(400).json({ error: 'Choose a different password' });
  }

  await db.run(
    'UPDATE App_User SET password_hash = ?, updated_at = ? WHERE user_id = ?',
    [await hashPassword(newPassword), new Date().toISOString(), req.user.user_id],
  );
  await db.run('DELETE FROM App_Session WHERE user_id = ?', [req.user.user_id]);
  await recordAudit({
    userId: req.user.user_id,
    email: req.user.email,
    action: 'auth.password_changed',
    entityType: 'user',
    entityId: req.user.user_id,
    ip: req.ip,
  });
  clearSessionCookie(res);
  return res.status(204).end();
}));

router.get('/users', authenticate, requireRole('admin'), asyncHandler(async (_req, res) => {
  const users = await db.all(
    `SELECT user_id, email, full_name, role, is_active, created_at
     FROM App_User ORDER BY created_at DESC, user_id DESC`,
    [],
    userColumns,
  );
  res.json({ users });
}));

router.post('/users', authenticate, requireRole('admin'), asyncHandler(async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const fullName = typeof req.body?.full_name === 'string' ? req.body.full_name.trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const role = req.body?.role;
  if (!isValidEmail(email) || !fullName || fullName.length > 120 || password.length < PASSWORD_MIN_LENGTH || !['admin', 'staff'].includes(role)) {
    return res.status(400).json({
      error: `Provide a valid email, name (up to 120 characters), password (at least ${PASSWORD_MIN_LENGTH} characters), and role (admin or staff)`,
    });
  }

  const passwordHash = await hashPassword(password);
  const now = new Date().toISOString();
  try {
    await db.run(
      `INSERT INTO App_User (email, full_name, password_hash, role, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, 1, ?, ?)`,
      [email, fullName, passwordHash, role, now, now],
    );
  } catch (error) {
    if (String(error.message).includes('UNIQUE constraint failed: App_User.email')) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    throw error;
  }

  const created = await db.get(
    'SELECT user_id, email, full_name, role, is_active, created_at FROM App_User WHERE email = ?',
    [email],
    userColumns,
  );
  await recordAudit({
    userId: req.user.user_id,
    email: req.user.email,
    action: 'user.created',
    entityType: 'user',
    entityId: created.user_id,
    details: { email, role },
    ip: req.ip,
  });
  res.status(201).json({ user: created });
}));

router.get('/audit', authenticate, requireRole('admin'), asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 25, 1), 100);
  const offset = (page - 1) * limit;
  const columns = ['audit_id', 'user_id', 'actor_email', 'action', 'entity_type', 'entity_id', 'details', 'ip_address', 'created_at'];
  const rows = await db.all(
    `SELECT audit_id, user_id, actor_email, action, entity_type, entity_id, details, ip_address, created_at
     FROM Audit_Log ORDER BY audit_id DESC LIMIT ? OFFSET ?`,
    [limit, offset],
    columns,
  );
  const count = await db.get('SELECT COUNT(*) AS total FROM Audit_Log', [], ['total']);
  res.json({ events: rows.map((row) => ({ ...row, details: JSON.parse(row.details) })), pagination: { page, limit, total: count.total } });
}));

module.exports = { router, authenticate, requireRole, bootstrapAdmin, recordAudit };
