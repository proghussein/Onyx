import crypto from 'node:crypto';

export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const notFound = (what = 'Resource') => new HttpError(404, `${what} not found`);

export const uid = (prefix = '') => prefix + crypto.randomBytes(5).toString('hex');

/** URL-safe slug. Keeps Latin letters, digits and Arabic letters. */
export function slugify(input = '') {
  const s = String(input)
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\u0621-\u064a\u0660-\u0669\s_-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return s || 'item';
}

export const RESERVED_SLUGS = ['admin', 'api', 'uploads', 'preview', 'sitemap.xml', 'robots.txt', 'ar', 'en'];

export function deepMerge(base, extra) {
  if (Array.isArray(base) || Array.isArray(extra)) return extra ?? base;
  if (base && typeof base === 'object' && extra && typeof extra === 'object') {
    const out = { ...base };
    for (const [k, v] of Object.entries(extra)) out[k] = k in base ? deepMerge(base[k], v) : v;
    return out;
  }
  return extra === undefined ? base : extra;
}

export const toInt = (v, def = 0) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? n : def;
};

export const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

export const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
