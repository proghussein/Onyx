import { db, J } from './index.js';
import { deepMerge } from '../lib/util.js';

/** Every configurable site option, with defaults. New keys added here appear automatically. */
export const DEFAULT_SETTINGS = {
  siteName: { ar: 'اسم الموقع', en: 'Site name' },
  tagline: { ar: '', en: '' },
  logo: '',
  logoLight: '',
  favicon: '',
  defaultLang: 'ar',
  contact: {
    phone: '',
    phone2: '',
    whatsapp: '',
    email: '',
    address: { ar: '', en: '' },
    hours: { ar: '', en: '' },
    mapEmbed: '',
  },
  social: { facebook: '', instagram: '', x: '', youtube: '', linkedin: '', tiktok: '' },
  theme: {
    primary: '#b08d57',
    dark: '#161412',
    light: '#f6f3ee',
    text: '#2a2622',
    fontHeadingEn: 'Playfair Display',
    fontBodyEn: 'Inter',
    fontHeadingAr: 'Noto Kufi Arabic',
    fontBodyAr: 'Cairo',
    radius: 'md',
  },
  header: {
    sticky: true,
    transparentOnHero: true,
    showLangSwitch: true,
    ctaShow: true,
    ctaLabel: { ar: 'اطلب عرض سعر', en: 'Get a quote' },
    ctaLink: '/contact',
  },
  footer: {
    about: { ar: '', en: '' },
    copyright: { ar: '© {year} جميع الحقوق محفوظة.', en: '© {year} All rights reserved.' },
    showContact: true,
  },
  entry: {
    quoteLink: '/contact',
    showWhatsapp: true,
    showRelated: true,
  },
  seo: {
    titleSuffix: { ar: '', en: '' },
    description: { ar: '', en: '' },
    ogImage: '',
    gaId: '',
  },
  whatsappButton: true,
  customCss: '',
};

export function getSettings() {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'site'").get();
  let stored = {};
  try {
    stored = row ? JSON.parse(row.value) : {};
  } catch {
    stored = {};
  }
  return deepMerge(DEFAULT_SETTINGS, stored);
}

export function saveSettings(value) {
  const merged = deepMerge(DEFAULT_SETTINGS, value || {});
  db.prepare("INSERT INTO settings (key, value) VALUES ('site', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(J(merged));
  return merged;
}
