import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import { db, parse, J, now } from '../db/index.js';
import { UPLOAD_DIR, config } from '../config.js';
import { HttpError, notFound } from '../lib/util.js';

const r = Router();

const ALLOWED = /^(image\/(jpeg|png|gif|webp|avif|svg\+xml)|video\/(mp4|webm)|application\/pdf)$/;

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '').slice(0, 6);
    const base = path
      .basename(file.originalname, path.extname(file.originalname))
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
    cb(null, `${base || 'file'}-${crypto.randomBytes(4).toString('hex')}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: config.maxUploadMB * 1024 * 1024, files: 30 },
  fileFilter: (_req, file, cb) => (ALLOWED.test(file.mimetype) ? cb(null, true) : cb(new HttpError(400, `File type not allowed: ${file.mimetype}`))),
});

const get = (id) => parse(db.prepare('SELECT * FROM media WHERE id = ?').get(id), ['alt']);

export function registerMedia({ filename, originalName, mime, size, alt = {} }) {
  const info = db
    .prepare('INSERT INTO media (filename, url, original_name, mime, size, alt, created_at) VALUES (?,?,?,?,?,?,?)')
    .run(filename, `/uploads/${filename}`, originalName || filename, mime, size || 0, J(alt), now());
  return get(info.lastInsertRowid);
}

r.get('/', (req, res) => {
  let rows = db.prepare('SELECT * FROM media ORDER BY id DESC').all().map((m) => parse(m, ['alt']));
  const q = String(req.query.q || '').toLowerCase();
  if (q) rows = rows.filter((m) => `${m.original_name} ${JSON.stringify(m.alt)}`.toLowerCase().includes(q));
  if (req.query.type === 'image') rows = rows.filter((m) => m.mime?.startsWith('image/'));
  if (req.query.type === 'video') rows = rows.filter((m) => m.mime?.startsWith('video/'));
  res.json(rows);
});

r.post('/', upload.array('files', 30), (req, res) => {
  const files = req.files || [];
  if (!files.length) throw new HttpError(400, 'No files uploaded');
  const created = files.map((f) => registerMedia({ filename: f.filename, originalName: f.originalname, mime: f.mimetype, size: f.size }));
  res.status(201).json(created);
});

r.put('/:id', (req, res) => {
  const m = get(req.params.id);
  if (!m) throw notFound('File');
  db.prepare('UPDATE media SET alt = ? WHERE id = ?').run(J(req.body?.alt ?? m.alt), m.id);
  res.json(get(m.id));
});

r.delete('/:id', (req, res) => {
  const m = get(req.params.id);
  if (!m) throw notFound('File');
  const file = path.join(UPLOAD_DIR, path.basename(m.filename));
  fs.rmSync(file, { force: true });
  db.prepare('DELETE FROM media WHERE id = ?').run(m.id);
  res.json({ ok: true });
});

export default r;
