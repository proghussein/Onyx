import { Router } from 'express';
import { db, parse, J, now, tx, uniqueSlug } from '../db/index.js';
import { HttpError, notFound, slugify, RESERVED_SLUGS, uid } from '../lib/util.js';

const r = Router();
const JSON_COLS = ['title', 'seo', 'blocks', 'options'];
const MAX_REVISIONS = 30;

const getPage = (id) => parse(db.prepare('SELECT * FROM pages WHERE id = ?').get(id), JSON_COLS);

function cleanSlug(input, fallback) {
  let s = slugify(input || fallback || 'page');
  if (RESERVED_SLUGS.includes(s)) s = `${s}-page`;
  return s;
}

r.get('/', (_req, res) => {
  const rows = db
    .prepare('SELECT id, slug, title, status, is_home, created_at, updated_at FROM pages ORDER BY is_home DESC, updated_at DESC')
    .all();
  res.json(rows.map((row) => parse(row, ['title'])));
});

r.get('/:id', (req, res) => {
  const page = getPage(req.params.id);
  if (!page) throw notFound('Page');
  res.json(page);
});

r.post('/', (req, res) => {
  const b = req.body || {};
  const title = b.title || {};
  const slug = uniqueSlug('pages', cleanSlug(b.slug, title.en || title.ar));
  const t = now();
  const isFirst = !db.prepare('SELECT id FROM pages LIMIT 1').get();
  const info = db
    .prepare(
      'INSERT INTO pages (slug, title, seo, blocks, options, status, is_home, created_at, updated_at, updated_by) VALUES (?,?,?,?,?,?,?,?,?,?)',
    )
    .run(slug, J(title), J(b.seo || {}), J(b.blocks || []), J(b.options || {}), b.status === 'published' ? 'published' : 'draft', isFirst ? 1 : 0, t, t, req.user.id);
  res.status(201).json(getPage(info.lastInsertRowid));
});

r.put('/:id', (req, res) => {
  const cur = getPage(req.params.id);
  if (!cur) throw notFound('Page');
  const b = req.body || {};
  const next = {
    title: b.title ?? cur.title,
    seo: b.seo ?? cur.seo,
    blocks: Array.isArray(b.blocks) ? b.blocks : cur.blocks,
    options: b.options ?? cur.options,
    status: b.status === 'published' || b.status === 'draft' ? b.status : cur.status,
    is_home: b.is_home !== undefined ? (b.is_home ? 1 : 0) : cur.is_home,
  };
  let slug = cur.slug;
  if (b.slug !== undefined && b.slug !== cur.slug) {
    slug = uniqueSlug('pages', cleanSlug(b.slug, next.title?.en), { exceptId: cur.id });
  }
  tx(() => {
    if (next.is_home) db.prepare('UPDATE pages SET is_home = 0 WHERE id != ?').run(cur.id);
    db.prepare(
      'UPDATE pages SET slug=?, title=?, seo=?, blocks=?, options=?, status=?, is_home=?, updated_at=?, updated_by=? WHERE id=?',
    ).run(slug, J(next.title), J(next.seo), J(next.blocks), J(next.options), next.status, next.is_home, now(), req.user.id, cur.id);
    db.prepare('INSERT INTO revisions (entity, entity_id, data, user_id, created_at) VALUES (?,?,?,?,?)').run(
      'page',
      cur.id,
      J({ ...next, slug }),
      req.user.id,
      now(),
    );
    db.prepare(
      `DELETE FROM revisions WHERE entity = 'page' AND entity_id = ? AND id NOT IN
       (SELECT id FROM revisions WHERE entity = 'page' AND entity_id = ? ORDER BY id DESC LIMIT ${MAX_REVISIONS})`,
    ).run(cur.id, cur.id);
  });
  res.json(getPage(cur.id));
});

r.post('/:id/duplicate', (req, res) => {
  const cur = getPage(req.params.id);
  if (!cur) throw notFound('Page');
  const slug = uniqueSlug('pages', `${cur.slug}-copy`);
  const title = Object.fromEntries(Object.entries(cur.title || {}).map(([k, v]) => [k, `${v} (${k === 'ar' ? 'نسخة' : 'copy'})`]));
  const blocks = (cur.blocks || []).map((b) => ({ ...b, id: uid('b_') }));
  const t = now();
  const info = db
    .prepare('INSERT INTO pages (slug, title, seo, blocks, options, status, is_home, created_at, updated_at, updated_by) VALUES (?,?,?,?,?,?,0,?,?,?)')
    .run(slug, J(title), J(cur.seo), J(blocks), J(cur.options), 'draft', t, t, req.user.id);
  res.status(201).json(getPage(info.lastInsertRowid));
});

r.delete('/:id', (req, res) => {
  const cur = getPage(req.params.id);
  if (!cur) throw notFound('Page');
  if (cur.is_home) throw new HttpError(400, 'Set another page as the home page before deleting this one');
  tx(() => {
    db.prepare("DELETE FROM revisions WHERE entity = 'page' AND entity_id = ?").run(cur.id);
    db.prepare('DELETE FROM pages WHERE id = ?').run(cur.id);
  });
  res.json({ ok: true });
});

r.get('/:id/revisions', (req, res) => {
  const rows = db
    .prepare(
      `SELECT r.id, r.created_at, u.name AS user_name FROM revisions r LEFT JOIN users u ON u.id = r.user_id
       WHERE r.entity = 'page' AND r.entity_id = ? ORDER BY r.id DESC`,
    )
    .all(req.params.id);
  res.json(rows);
});

r.get('/:id/revisions/:rid', (req, res) => {
  const row = db.prepare("SELECT * FROM revisions WHERE id = ? AND entity = 'page' AND entity_id = ?").get(req.params.rid, req.params.id);
  if (!row) throw notFound('Revision');
  res.json(parse(row, ['data']));
});

export default r;
