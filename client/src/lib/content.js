import { tr } from './i18n.jsx';

export const uid = (p = 'b_') => p + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);

export const clone = (v) => (typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v)));

/** Resolve an internal CMS link ("/about") into a language-prefixed path ("/ar/about"). */
export function resolveHref(to, lang) {
  if (!to) return null;
  if (/^(https?:)?\/\//.test(to)) return { href: to, external: true, newTab: true };
  if (/^(mailto:|tel:|whatsapp:)/.test(to)) return { href: to, external: true, newTab: false };
  if (to.startsWith('#')) return { href: to, external: true, newTab: false };
  const path = to.startsWith('/') ? to : `/${to}`;
  return { href: path === '/' ? `/${lang}` : `/${lang}${path}`, external: false };
}

/** Display value of a collection field for cards/spec tables. */
export function fieldDisplay(field, value, lang) {
  if (value == null || value === '') return '';
  switch (field?.type) {
    case 'select': {
      const o = field.options?.find((x) => x.value === value);
      return o ? tr(o.label, lang) : String(value);
    }
    case 'boolean':
      return value ? '✓' : '';
    case 'text':
    case 'textarea':
      return field.localized ? tr(value, lang) : typeof value === 'object' ? tr(value, lang) : String(value);
    default:
      return typeof value === 'object' ? tr(value, lang) : String(value);
  }
}

export const entryPath = (collectionSlug, entrySlug) => `/${collectionSlug}/${entrySlug}`;

export function whatsappUrl(number, text = '') {
  const n = String(number || '').replace(/[^\d]/g, '');
  return n ? `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ''}` : null;
}

/** YouTube / Vimeo URL → embeddable URL, or null for direct video files. */
export function videoEmbed(url = '') {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0`;
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return null;
}
