import { Router } from 'express';
import { db, parse, J, now, tx, uniqueSlug } from '../db/index.js';
import { HttpError, notFound, slugify, RESERVED_SLUGS } from '../lib/util.js';
import { requireRole } from '../middleware/auth.js';

/**
 * Collections = client-defined content types (Products, Projects, Services, News...).
 * Each collection declares its fields; entries store values in a JSON `data` column.
 */
export const collections = Router();
export const entries = Router();

const C_COLS = ['name', 'fields', 'options'];
const E_COLS = ['title', 'data'];
const getCollection = (id) => parse(db.prepare('SELECT * FROM collections WHERE id = ?').get(id), C_COLS);
const getEntry = (id) => parse(db.prepare('SELECT * FROM entries WHERE id = ?').get(id), E_COLS);

const FIELD_TYPES = ['text', 'textarea', 'richtext', 'number', 'boolean', 'select', 'image', 'gallery', 'link', 'color', 'date'];

function cleanFields(fields = []) {
  if (!Array.isArray(fields)) throw new HttpError(400, 'fields must be an array');
  const seen = new Set();
  return fields.map((f) => {
    const key = slugify(f.key || f.label?.en || 'field').replace(/-/g, '_');
    if (seen.has(key) || ['title', 'slug', 'cover', 'status'].includes(key)) throw new HttpError(400, `Duplicate or reserved field key: ${key}`);
    seen.add(key);
    if (!FIELD_TYPES.includes(f.type)) throw new HttpError(400, `Unknown field type: ${f.type}`);
    return {
      key,
      type: f.type,
      label: f.label || { ar: key, en: key },
      localized: ['text', 'textarea', 'richtext'].includes(f.type) ? !!f.localized : false,
      required: !!f.required,
      options: f.type === 'select' ? (f.options || []).filter((o) => o.value) : undefined,
      showInSpecs: f.showInSpecs !== false,
    };
  });
}

function cleanCollectionSlug(input, exceptId) {
  let s = slugify(input || 'collection');
  if (RESERVED_SLUGS.includes(s)) s = `${s}-items`;
  return uniqueSlug('collections', s, { exceptId });
}

collections.get('/', (_req, res) => {
  const rows = db
    .prepare('SELECT c.*, (SELECT COUNT(*) FROM entries e WHERE e.collection_id = c.id) AS count FROM collections c ORDER BY c.sort, c.id')
    .all();
  res.json(rows.map((row) => parse(row, C_COLS)));
});

collections.get('/:id', (req, res) => {
  const c = getCollection(req.params.id);
  if (!c) throw notFound('Collection');
  res.json(c);
});

collections.post('/', requireRole('admin'), (req, res) => {
  const b = req.body || {};
  const t = now();
  const slug = cleanCollectionSlug(b.slug || b.name?.en || b.name?.ar);
  const info = db
    .prepare('INSERT INTO collections (slug, name, fields, options, sort, created_at, updated_at) VALUES (?,?,?,?,?,?,?)')
    .run(slug, J(b.name || {}), J(cleanFields(b.fields)), J(b.options || {}), Number(b.sort) || 0, t, t);
  res.status(201).json(getCollection(info.lastInsertRowid));
});

collections.put('/:id', requireRole('admin'), (req, res) => {
  const cur = getCollection(req.params.id);
  if (!cur) throw notFound('Collection');
  const b = req.body || {};
  const slug = b.slug && b.slug !== cur.slug ? cleanCollectionSlug(b.slug, cur.id) : cur.slug;
  db.prepare('UPDATE collections SET slug=?, name=?, fields=?, options=?, sort=?, updated_at=? WHERE id=?').run(
    slug,
    J(b.name ?? cur.name),
    J(b.fields ? cleanFields(b.fields) : cur.fields),
    J(b.options ?? cur.options),
    Number(b.sort ?? cur.sort) || 0,
    now(),
    cur.id,
  );
  res.json(getCollection(cur.id));
});

collections.delete('/:id', requireRole('admin'), (req, res) => {
  db.prepare('DELETE FROM collections WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

collections.get('/:id/entries', (req, res) => {
  const c = getCollection(req.params.id);
  if (!c) throw notFound('Collection');
  let rows = db.prepare('SELECT * FROM entries WHERE collection_id = ? ORDER BY sort ASC, id DESC').all(c.id).map((e) => parse(e, E_COLS));
  const q = String(req.query.q || '').trim().toLowerCase();
  if (q) rows = rows.filter((e) => JSON.stringify(e.title).toLowerCase().includes(q) || e.slug.includes(q));
  if (req.query.status) rows = rows.filter((e) => e.status === req.query.status);
  res.json(rows);
});

collections.post('/:id/entries', (req, res) => {
  const c = getCollection(req.params.id);
  if (!c) throw notFound('Collection');
  const b = req.body || {};
  const slug = uniqueSlug('entries', slugify(b.slug || b.title?.en || b.title?.ar), { where: 'AND collection_id = ?', params: [c.id] });
  const t = now();
  const maxSort = db.prepare('SELECT COALESCE(MAX(sort), 0) AS m FROM entries WHERE collection_id = ?').get(c.id).m;
  const info = db
    .prepare('INSERT INTO entries (collection_id, slug, title, cover, data, status, sort, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)')
    .run(c.id, slug, J(b.title || {}), b.cover || null, J(b.data || {}), b.status === 'draft' ? 'draft' : 'published', maxSort + 1, t, t);
  res.status(201).json(getEntry(info.lastInsertRowid));
});

collections.put('/:id/entries/reorder', (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
  const stmt = db.prepare('UPDATE entries SET sort = ? WHERE id = ? AND collection_id = ?');
  tx(() => ids.forEach((id, i) => stmt.run(i + 1, id, req.params.id)));
  res.json({ ok: true });
});

entries.get('/:id', (req, res) => {
  const e = getEntry(req.params.id);
  if (!e) throw notFound('Entry');
  res.json(e);
});

entries.put('/:id', (req, res) => {
  const cur = getEntry(req.params.id);
  if (!cur) throw notFound('Entry');
  const b = req.body || {};
  const slug =
    b.slug !== undefined && b.slug !== cur.slug
      ? uniqueSlug('entries', slugify(b.slug), { where: 'AND collection_id = ?', params: [cur.collection_id], exceptId: cur.id })
      : cur.slug;
  db.prepare('UPDATE entries SET slug=?, title=?, cover=?, data=?, status=?, sort=?, updated_at=? WHERE id=?').run(
    slug,
    J(b.title ?? cur.title),
    (b.cover !== undefined ? b.cover : cur.cover) || null,
    J(b.data ?? cur.data),
    b.status === 'draft' || b.status === 'published' ? b.status : cur.status,
    Number(b.sort ?? cur.sort) || 0,
    now(),
    cur.id,
  );
  res.json(getEntry(cur.id));
});

entries.post('/:id/duplicate', (req, res) => {
  const cur = getEntry(req.params.id);
  if (!cur) throw notFound('Entry');
  const slug = uniqueSlug('entries', `${cur.slug}-copy`, { where: 'AND collection_id = ?', params: [cur.collection_id] });
  const t = now();
  const info = db
    .prepare('INSERT INTO entries (collection_id, slug, title, cover, data, status, sort, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)')
    .run(cur.collection_id, slug, J(cur.title), cur.cover, J(cur.data), 'draft', cur.sort, t, t);
  res.status(201).json(getEntry(info.lastInsertRowid));
});

entries.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM entries WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

