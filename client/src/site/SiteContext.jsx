import { createContext, useContext, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { get } from '../lib/api.js';
import { tr } from '../lib/i18n.jsx';

const EMPTY = { settings: { theme: {}, contact: {}, social: {}, header: {}, footer: {}, seo: {}, entry: {} }, menus: {}, pages: [], collections: [] };

export function useBootstrap() {
  return useQuery({ queryKey: ['bootstrap'], queryFn: () => get('/public/bootstrap'), staleTime: 60_000 });
}

export function useSite() {
  const { data } = useBootstrap();
  return data || EMPTY;
}

const RADIUS = { none: '0px', sm: '4px', md: '10px', lg: '18px', xl: '28px' };

/** Push the client's theme (colors, fonts, radius, custom CSS) into CSS variables. */
export function useTheme(settings, lang) {
  useEffect(() => {
    if (!settings) return;
    const th = settings.theme || {};
    const s = document.documentElement.style;
    s.setProperty('--brand', th.primary || '#b08d57');
    s.setProperty('--ink', th.dark || '#161412');
    s.setProperty('--cream', th.light || '#f6f3ee');
    s.setProperty('--body-text', th.text || '#2a2622');
    s.setProperty('--radius', RADIUS[th.radius] || RADIUS.md);
    const heading = lang === 'ar' ? th.fontHeadingAr : th.fontHeadingEn;
    const body = lang === 'ar' ? th.fontBodyAr : th.fontBodyEn;
    s.setProperty('--font-h', `"${heading || 'Playfair Display'}", "${th.fontBodyAr || 'Cairo'}", serif`);
    s.setProperty('--font-b', `"${body || 'Inter'}", "${th.fontBodyAr || 'Cairo'}", sans-serif`);

    let style = document.getElementById('cms-custom-css');
    if (!style) {
      style = document.createElement('style');
      style.id = 'cms-custom-css';
      document.head.appendChild(style);
    }
    style.textContent = settings.customCss || '';

    if (settings.favicon) {
      const link = document.querySelector('link[rel="icon"]');
      if (link) link.href = settings.favicon;
    }
  }, [settings, lang]);

  // Google Analytics (optional)
  useEffect(() => {
    const id = settings?.seo?.gaId;
    if (!id || document.getElementById('cms-ga')) return;
    const s = document.createElement('script');
    s.id = 'cms-ga';
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      window.dataLayer.push(arguments); // eslint-disable-line prefer-rest-params
    };
    window.gtag('js', new Date());
    window.gtag('config', id);
  }, [settings?.seo?.gaId]);
}

/** Set <title> and meta description for the current page. */
export function useMeta({ title, description, image }, settings, lang) {
  useEffect(() => {
    const suffix = tr(settings?.seo?.titleSuffix, lang) || tr(settings?.siteName, lang);
    document.title = title ? (suffix && suffix !== title ? `${title} | ${suffix}` : title) : suffix || '';
    const desc = description || tr(settings?.seo?.description, lang);
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.content = desc || '';
  }, [title, description, image, settings, lang]);
}

/** Lets a page tell the layout whether the header should float transparently over a hero. */
const LayoutCtx = createContext({ overlay: false, setOverlay: () => {} });
export function LayoutProvider({ children }) {
  const [overlay, setOverlay] = useState(false);
  return <LayoutCtx.Provider value={{ overlay, setOverlay }}>{children}</LayoutCtx.Provider>;
}
export const useLayout = () => useContext(LayoutCtx);

export const HERO_TYPES = ['hero', 'slider'];
export const startsWithHero = (blocks = []) => HERO_TYPES.includes(blocks.find((b) => !b.hidden)?.type);
