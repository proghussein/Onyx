import { createContext, useContext, useEffect, useMemo } from 'react';
import { strings } from './strings.js';

/** Add a language here (and its strings) to make the whole CMS support it. */
export const LANGS = ['ar', 'en'];
export const LANG_META = {
  ar: { label: 'العربية', short: 'ع', dir: 'rtl', locale: 'ar-EG' },
  en: { label: 'English', short: 'EN', dir: 'ltr', locale: 'en-US' },
};
export const DEFAULT_LANG = 'ar';
export const isLang = (l) => LANGS.includes(l);
export const dirOf = (l) => LANG_META[l]?.dir || 'ltr';

/** Resolve a localized value ({ar, en}) to a string for `lang`, with fallback to any other language. */
export function tr(value, lang, fallback = true) {
  if (value == null) return '';
  if (typeof value !== 'object' || Array.isArray(value)) return String(value);
  if (value[lang]) return value[lang];
  if (!fallback) return '';
  for (const l of LANGS) if (value[l]) return value[l];
  return '';
}

const fmt = (s, vars) => (vars ? String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '') : s);

const Ctx = createContext(null);

export function I18nProvider({ lang, children }) {
  const value = useMemo(
    () => ({
      lang,
      dir: dirOf(lang),
      tr: (v) => tr(v, lang),
      t: (key, vars) => fmt(strings[lang]?.[key] ?? strings.en[key] ?? key, vars),
      fmtDate: (d, opts = { dateStyle: 'medium' }) => (d ? new Intl.DateTimeFormat(LANG_META[lang]?.locale, opts).format(new Date(d)) : ''),
      fmtNum: (n) => new Intl.NumberFormat(LANG_META[lang]?.locale).format(n),
    }),
    [lang],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}

/** Sync <html lang/dir> with the active language. */
export function useDocumentLang(lang) {
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dirOf(lang);
  }, [lang]);
}
