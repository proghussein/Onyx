import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { db, parse } from '../db/index.js';
import { getSettings } from '../db/settings.js';
import { CLIENT_DIST, config, LANGS } from '../config.js';
import { esc } from '../lib/util.js';

export const seo = Router();

const baseUrl = (req) => config.siteUrl || `${req.protocol}://${req.get('host')}`;
const tr = (v, lang) => (v && typeof v === 'object' ? v[lang] || Object.values(v).find(Boolean) || '' : v || '');

seo.get('/sitemap.xml', (req, res) => {
  const base = baseUrl(req);
  const urls = [];
  const pages = db.prepare("SELECT slug, is_home, updated_at FROM pages WHERE status = 'published'").all();
  for (const p of pages) for (const l of LANGS) urls.push({ loc: `${base}/${l}${p.is_home ? '' : `/${p.slug}`}`, lastmod: p.updated_at });
  const cols = db.prepare('SELECT id, slug, options FROM collections').all().map((c) => parse(c, ['options']));
  for (const c of cols) {
    if (c.options?.detailPage === false) continue;
    const items = db.prepare("SELECT slug, updated_at FROM entries WHERE collection_id = ? AND status = 'published'").all(c.id);
    for (const e of items) for (const l of LANGS) urls.push({ loc: `${base}/${l}/${c.slug}/${e.slug}`, lastmod: e.updated_at });
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${esc(encodeURI(u.loc))}</loc><lastmod>${u.lastmod?.slice(0, 10)}</lastmod></url>`)
    .join('\n')}\n</urlset>`;
  res.type('application/xml').send(xml);
});

seo.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /preview\n\nSitemap: ${baseUrl(req)}/sitemap.xml\n`);
});

/** Production: serve the React build and inject per-page <title>/meta for SEO & social sharing. */
let template = null;
export function spaHandler(req, res) {
  if (!template) template = fs.readFileSync(path.join(CLIENT_DIST, 'index.html'), 'utf8');
  const settings = getSettings();
  const [, seg1, seg2, seg3] = decodeURIComponent(req.path).split('/');
  const lang = LANGS.includes(seg1) ? seg1 : settings.defaultLang;
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const siteName = tr(settings.siteName, lang);
  let title = siteName;
  let description = tr(settings.seo?.description, lang);
  let image = settings.seo?.ogImage || '';

  if (LANGS.includes(seg1)) {
    if (seg2 && seg3) {
      const c = db.prepare('SELECT id FROM collections WHERE slug = ?').get(seg2);
      const e = c && parse(db.prepare("SELECT title, cover, data FROM entries WHERE collection_id = ? AND slug = ? AND status = 'published'").get(c.id, seg3), ['title', 'data']);
      if (e) {
        title = `${tr(e.title, lang)} | ${siteName}`;
        description = tr(e.data?.summary, lang) || description;
        image = e.cover || image;
      }
    } else {
      const page = seg2
        ? db.prepare("SELECT title, seo FROM pages WHERE slug = ? AND status = 'published'").get(seg2)
        : db.prepare("SELECT title, seo FROM pages WHERE is_home = 1 AND status = 'published'").get();
      const p = parse(page, ['title', 'seo']);
      if (p) {
        const pageTitle = tr(p.seo?.title, lang) || tr(p.title, lang);
        title = seg2 ? `${pageTitle} | ${siteName}` : `${siteName}${tr(settings.tagline, lang) ? ` | ${tr(settings.tagline, lang)}` : ''}`;
        description = tr(p.seo?.description, lang) || description;
        image = p.seo?.image || image;
      }
    }
  }
  const abs = (u) => (u && u.startsWith('/') ? `${baseUrl(req)}${u}` : u);
  const meta = [
    `<meta name="description" content="${esc(description)}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:site_name" content="${esc(siteName)}">`,
    `<meta property="og:locale" content="${lang === 'ar' ? 'ar_EG' : 'en_US'}">`,
    image ? `<meta property="og:image" content="${esc(abs(image))}">` : '',
    `<meta name="twitter:card" content="summary_large_image">`,
    ...LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${esc(`${baseUrl(req)}/${l}${seg2 ? `/${seg2}` : ''}${seg3 ? `/${seg3}` : ''}`)}">`),
  ].join('\n    ');
  const html = template
    .replace(/<html[^>]*>/, `<html lang="${lang}" dir="${dir}">`)
    .replace(/<title>.*?<\/title>/s, `<title>${esc(title)}</title>`)
    .replace('</head>', `    ${meta}\n  </head>`);
  res.set('Cache-Control', 'no-cache').type('html').send(html);
}

export const hasClientBuild = () => fs.existsSync(path.join(CLIENT_DIST, 'index.html'));
