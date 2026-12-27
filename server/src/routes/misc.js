import { Router } from 'express';
import { db, parse, J, now } from '../db/index.js';
import { getSettings, saveSettings } from '../db/settings.js';
import { hashPassword } from '../lib/password.js';
import { requireRole, ROLES } from '../middleware/auth.js';
import { HttpError, notFound, slugify } from '../lib/util.js';

/* ---------------------------------- Menus --------------------------------- */
export const menus = Router();
const getMenu = (id) => parse(db.prepare('SELECT * FROM menus WHERE id = ?').get(id), ['items']);

menus.get('/', (_req, res) => res.json(db.prepare('SELECT * FROM menus ORDER BY id').all().map((m) => parse(m, ['items']))));
menus.get('/:id', (req, res) => {
  const m = getMenu(req.params.id);
  if (!m) throw notFound('Menu');
  res.json(m);
});
menus.post('/', (req, res) => {
  const { key, name = '', items = [] } = req.body || {};
  const k = slugify(key || name || 'menu');
  if (db.prepare('SELECT id FROM menus WHERE key = ?').get(k)) throw new HttpError(400, 'A menu with this key already exists');
  const info = db.prepare('INSERT INTO menus (key, name, items, updated_at) VALUES (?,?,?,?)').run(k, name, J(items), now());
  res.status(201).json(getMenu(info.lastInsertRowid));
});
menus.put('/:id', (req, res) => {
  const m = getMenu(req.params.id);
  if (!m) throw notFound('Menu');
  const { name = m.name, items = m.items } = req.body || {};
  db.prepare('UPDATE menus SET name = ?, items = ?, updated_at = ? WHERE id = ?').run(name, J(items), now(), m.id);
  res.json(getMenu(m.id));
});
menus.delete('/:id', (req, res) => {
  const m = getMenu(req.params.id);
  if (m && ['header', 'footer'].includes(m.key)) throw new HttpError(400, 'Header and footer menus cannot be deleted');
  db.prepare('DELETE FROM menus WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

/* -------------------------------- Settings -------------------------------- */
export const settings = Router();
settings.get('/', (_req, res) => res.json(getSettings()));
settings.put('/', requireRole('admin'), (req, res) => res.json(saveSettings(req.body)));

/* -------------------------------- Messages -------------------------------- */
export const messages = Router();
messages.get('/', (req, res) => {
  let rows = db.prepare('SELECT * FROM messages ORDER BY id DESC').all().map((m) => parse(m, ['data']));
  if (req.query.status === 'unread') rows = rows.filter((m) => !m.is_read);
  res.json(rows);
});
messages.put('/:id', (req, res) => {
  db.prepare('UPDATE messages SET is_read = ? WHERE id = ?').run(req.body?.is_read ? 1 : 0, req.params.id);
  res.json(parse(db.prepare('SELECT * FROM messages WHERE id = ?').get(req.params.id), ['data']));
});
messages.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM messages WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

/* ---------------------------------- Users --------------------------------- */
export const users = Router();
users.use(requireRole('admin'));
const userCols = 'id, name, email, role, last_login, created_at';

users.get('/', (_req, res) => res.json(db.prepare(`SELECT ${userCols} FROM users ORDER BY id`).all()));
users.post('/', (req, res) => {
  const { name = '', email, password, role = 'editor' } = req.body || {};
  if (!email || !password) throw new HttpError(400, 'Email and password are required');
  if (String(password).length < 8) throw new HttpError(400, 'Password must be at least 8 characters');
  if (!ROLES.includes(role)) throw new HttpError(400, 'Invalid role');
  if (db.prepare('SELECT id FROM users WHERE email = ? COLLATE NOCASE').get(email)) throw new HttpError(400, 'Email already in use');
  const info = db.prepare('INSERT INTO users (name, email, password, role, created_at) VALUES (?,?,?,?,?)').run(name, email.trim(), hashPassword(password), role, now());
  res.status(201).json(db.prepare(`SELECT ${userCols} FROM users WHERE id = ?`).get(info.lastInsertRowid));
});
users.put('/:id', (req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!u) throw notFound('User');
  const { name = u.name, email = u.email, role = u.role, password } = req.body || {};
  if (!ROLES.includes(role)) throw new HttpError(400, 'Invalid role');
  if (u.role === 'admin' && role !== 'admin') {
    const admins = db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'").get().n;
    if (admins <= 1) throw new HttpError(400, 'There must be at least one admin');
  }
  if (password) {
    if (String(password).length < 8) throw new HttpError(400, 'Password must be at least 8 characters');
    db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashPassword(password), u.id);
  }
  db.prepare('UPDATE users SET name = ?, email = ?, role = ? WHERE id = ?').run(name, email, role, u.id);
  res.json(db.prepare(`SELECT ${userCols} FROM users WHERE id = ?`).get(u.id));
});
users.delete('/:id', (req, res) => {
  if (Number(req.params.id) === req.user.id) throw new HttpError(400, 'You cannot delete your own account');
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

/* -------------------------------- Dashboard ------------------------------- */
export const stats = Router();
stats.get('/', (_req, res) => {
  const n = (sql) => db.prepare(sql).get().n;
  res.json({
    pages: n('SELECT COUNT(*) AS n FROM pages'),
    published: n("SELECT COUNT(*) AS n FROM pages WHERE status = 'published'"),
    entries: n('SELECT COUNT(*) AS n FROM entries'),
    collections: n('SELECT COUNT(*) AS n FROM collections'),
    media: n('SELECT COUNT(*) AS n FROM media'),
    messages: n('SELECT COUNT(*) AS n FROM messages'),
    unread: n('SELECT COUNT(*) AS n FROM messages WHERE is_read = 0'),
    globals: n('SELECT COUNT(*) AS n FROM globals'),
    recentPages: db.prepare('SELECT id, slug, title, status, updated_at FROM pages ORDER BY updated_at DESC LIMIT 5').all().map((p) => parse(p, ['title'])),
    recentMessages: db.prepare('SELECT * FROM messages ORDER BY id DESC LIMIT 5').all().map((m) => parse(m, ['data'])),
  });
});
