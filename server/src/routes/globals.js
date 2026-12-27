import { Router } from 'express';
import { db, parse, J, now } from '../db/index.js';
import { notFound } from '../lib/util.js';

/** Reusable widgets: a named group of blocks that can be placed on many pages and edited once. */
const r = Router();
const get = (id) => parse(db.prepare('SELECT * FROM globals WHERE id = ?').get(id), ['blocks']);

r.get('/', (_req, res) => {
  const rows = db.prepare('SELECT * FROM globals ORDER BY updated_at DESC').all().map((g) => parse(g, ['blocks']));
  // usage count: how many pages reference each global
  const pages = db.prepare('SELECT blocks FROM pages').all();
  const usage = {};
  for (const p of pages) {
    for (const m of p.blocks.matchAll(/"globalId":"?(\d+)"?/g)) usage[m[1]] = (usage[m[1]] || 0) + 1;
  }
  res.json(rows.map((g) => ({ id: g.id, name: g.name, count: g.blocks.length, types: g.blocks.map((b) => b.type), usage: usage[g.id] || 0, updated_at: g.updated_at })));
});

r.get('/:id', (req, res) => {
  const g = get(req.params.id);
  if (!g) throw notFound('Reusable widget');
  res.json(g);
});

r.post('/', (req, res) => {
  const { name = 'Reusable widget', blocks = [] } = req.body || {};
  const t = now();
  const info = db.prepare('INSERT INTO globals (name, blocks, created_at, updated_at) VALUES (?,?,?,?)').run(String(name), J(blocks), t, t);
  res.status(201).json(get(info.lastInsertRowid));
});

r.put('/:id', (req, res) => {
  const cur = get(req.params.id);
  if (!cur) throw notFound('Reusable widget');
  const { name = cur.name, blocks = cur.blocks } = req.body || {};
  db.prepare('UPDATE globals SET name = ?, blocks = ?, updated_at = ? WHERE id = ?').run(String(name), J(blocks), now(), cur.id);
  res.json(get(cur.id));
});

r.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM globals WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

export default r;
