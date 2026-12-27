import { Router } from 'express';
import { db, now } from '../db/index.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { HttpError } from '../lib/util.js';

const r = Router();

// Very small in-memory brute-force protection: 10 failed attempts / 15 min per IP.
const attempts = new Map();
function tooMany(ip) {
  const entry = attempts.get(ip);
  if (!entry) return false;
  if (Date.now() - entry.first > 15 * 60_000) {
    attempts.delete(ip);
    return false;
  }
  return entry.count >= 10;
}
function fail(ip) {
  const entry = attempts.get(ip) || { count: 0, first: Date.now() };
  entry.count += 1;
  attempts.set(ip, entry);
}

r.post('/login', (req, res) => {
  const { email = '', password = '' } = req.body || {};
  if (tooMany(req.ip)) throw new HttpError(429, 'Too many attempts, try again later');
  const user = db.prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE').get(String(email).trim());
  if (!user || !verifyPassword(password, user.password)) {
    fail(req.ip);
    throw new HttpError(401, 'Invalid email or password');
  }
  attempts.delete(req.ip);
  db.prepare('UPDATE users SET last_login = ? WHERE id = ?').run(now(), user.id);
  const safe = { id: user.id, name: user.name, email: user.email, role: user.role };
  res.json({ token: signToken(safe), user: safe });
});

r.get('/me', requireAuth, (req, res) => res.json({ user: req.user }));

r.put('/me', requireAuth, (req, res) => {
  const { name, email, currentPassword, newPassword } = req.body || {};
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (newPassword) {
    if (!verifyPassword(currentPassword || '', user.password)) throw new HttpError(400, 'Current password is incorrect');
    if (String(newPassword).length < 8) throw new HttpError(400, 'Password must be at least 8 characters');
    db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashPassword(newPassword), user.id);
  }
  if (email && email !== user.email) {
    const taken = db.prepare('SELECT id FROM users WHERE email = ? COLLATE NOCASE AND id != ?').get(email, user.id);
    if (taken) throw new HttpError(400, 'Email already in use');
  }
  db.prepare('UPDATE users SET name = ?, email = ? WHERE id = ?').run(name ?? user.name, email ?? user.email, user.id);
  res.json({ user: db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(user.id) });
});

export default r;
