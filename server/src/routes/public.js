import { Router } from 'express';
import { db, parse, J, now } from '../db/index.js';
import { getSettings } from '../db/settings.js';
import { HttpError, notFound, toInt } from '../lib/util.js';

/** Read-only API consumed by the public website (and the builder preview). */
const r = Router();

const pageCols = ['title', 'seo', 'blocks', 'options'];
const collectionBySlug = (slug) => parse(db.prepare('SELECT * FROM collections WHERE slug = ?').get(slug), ['name', 'fields', 'options']);
const publicEntry = (e) => ({ id: e.id, slug: e.slug, title: e.title, cover: e.cover, data: e.data, sort: e.sort, created_at: e.created_at });

r.get('/bootstrap', (_req, res) => {
  const settings = getSettings();
  const menus = Object.fromEntries(db.prepare('SELECT key, items FROM menus').all().map((m) => [m.key, JSON.parse(m.items)]));
  const pages = db.prepare("SELECT slug, title, is_home FROM pages WHERE status = 'published'").all().map((p) => parse(p, ['title']));
  const collections = db.prepare('SELECT id, slug, name, fields, options FROM collections ORDER BY sort, id').all().map((c) => parse(c, ['name', 'fields', 'options']));
  res.set('Cache-Control', 'no-cache').json({ settings, menus, pages, collections });
});

r.get('/home', (_req, res) => {
  const page =
    db.prepare("SELECT * FROM pages WHERE is_home = 1 AND status = 'published'").get() ||
    db.prepare("SELECT * FROM pages WHERE status = 'published' ORDER BY id LIMIT 1").get();
  if (!page) throw notFound('Page');
  res.json(parse(page, pageCols));
});

r.get('/pages/:slug', (req, res) => {
  const page = db.prepare("SELECT * FROM pages WHERE slug = ? AND status = 'published'").get(req.params.slug);
  if (!page) throw notFound('Page');
  res.json(parse(page, pageCols));
});

r.get('/globals/:id', (req, res) => {
  const g = parse(db.prepare('SELECT id, name, blocks FROM globals WHERE id = ?').get(req.params.id), ['blocks']);
  if (!g) throw notFound('Reusable widget');
  res.json(g);
});

r.get('/collections/:slug/entries', (req, res) => {
  const c = collectionBySlug(req.params.slug);
  if (!c) throw notFound('Collection');
  let rows = db
    .prepare("SELECT * FROM entries WHERE collection_id = ? AND status = 'published' ORDER BY sort ASC, id DESC")
    .all(c.id)
    .map((e) => parse(e, ['title', 'data']));
  if (req.query.featured === '1') rows = rows.filter((e) => e.data?.featured);
  if (req.query.exclude) rows = rows.filter((e) => e.slug !== req.query.exclude);
  for (const [k, v] of Object.entries(req.query)) {
    if (k.startsWith('f_')) rows = rows.filter((e) => String(e.data?.[k.slice(2)] ?? '') === String(v));
  }
  if (req.query.sort === 'newest') rows.sort((a, b) => b.id - a.id);
  if (req.query.sort === 'oldest') rows.sort((a, b) => a.id - b.id);
  const limit = Math.min(Math.max(toInt(req.query.limit, 100), 1), 500);
  res.json({ total: rows.length, items: rows.slice(0, limit).map(publicEntry) });
});

r.get('/collections/:slug/entries/:entry', (req, res) => {
  const c = collectionBySlug(req.params.slug);
  if (!c) throw notFound('Collection');
  const e = parse(
    db.prepare("SELECT * FROM entries WHERE collection_id = ? AND slug = ? AND status = 'published'").get(c.id, req.params.entry),
    ['title', 'data'],
  );
  if (!e) throw notFound('Entry');
  const related = db
    .prepare("SELECT * FROM entries WHERE collection_id = ? AND status = 'published' AND id != ? ORDER BY sort ASC, id DESC LIMIT 4")
    .all(c.id, e.id)
    .map((x) => publicEntry(parse(x, ['title', 'data'])));
  res.json({ entry: publicEntry(e), related });
});

// Form submissions (contact / quote forms built in the page builder)
const hits = new Map();
r.post('/forms/:form', (req, res) => {
  const b = req.body || {};
  if (b._hp) return res.json({ ok: true }); // honeypot: silently ignore bots
  const ip = req.ip || 'unknown';
  const list = (hits.get(ip) || []).filter((t) => Date.now() - t < 10 * 60_000);
  if (list.length >= 8) throw new HttpError(429, 'Too many submissions, please try again later');
  hits.set(ip, [...list, Date.now()]);

  const data = {};
  for (const [k, v] of Object.entries(b)) {
    if (k.startsWith('_')) continue;
    data[String(k).slice(0, 60)] = String(v ?? '').slice(0, 5000);
  }
  if (Object.keys(data).length > 40) throw new HttpError(400, 'Too many fields');
  if (!Object.values(data).some((v) => v.trim())) throw new HttpError(400, 'Form is empty');
  const form = String(req.params.form).slice(0, 40);
  db.prepare('INSERT INTO messages (form, data, page, ip, created_at) VALUES (?,?,?,?,?)').run(form, J(data), String(b._page || '').slice(0, 200), ip, now());
  res.status(201).json({ ok: true });
});

export default r;
