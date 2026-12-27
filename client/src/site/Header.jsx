import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, ChevronDown, Gem, Phone } from 'lucide-react';
import { useI18n, LANGS, LANG_META } from '../lib/i18n.jsx';
import { resolveHref } from '../lib/content.js';
import { useSite } from './SiteContext.jsx';
import { SmartLink } from '../widgets/ui.jsx';

export function Logo({ light }) {
  const { tr, lang } = useI18n();
  const { settings } = useSite();
  const src = light && settings.logoLight ? settings.logoLight : settings.logo;
  return (
    <Link to={`/${lang}`} className="flex items-center gap-3" aria-label={tr(settings.siteName)}>
      {src ? (
        <img src={src} alt={tr(settings.siteName)} className="h-10 w-auto md:h-12" />
      ) : (
        <>
          <span className="grid size-10 place-items-center rounded-cms border border-brand/50 text-brand">
            <Gem className="size-5" strokeWidth={1.5} />
          </span>
          <span className="leading-tight">
            <span className="block font-heading text-xl font-semibold tracking-wide">{tr(settings.siteName)}</span>
            {tr(settings.tagline) && <span className="block text-[10px] uppercase tracking-[0.3em] opacity-60">{tr(settings.tagline)}</span>}
          </span>
        </>
      )}
    </Link>
  );
}

export function LangSwitch({ className = '' }) {
  const { lang } = useI18n();
  const { pathname, search } = useLocation();
  return (
    <div className={`flex items-center gap-1 text-sm ${className}`}>
      {LANGS.filter((l) => l !== lang).map((l) => {
        const parts = pathname.split('/');
        parts[1] = l;
        return (
          <Link key={l} to={parts.join('/') + search} className="rounded-cms px-3 py-1.5 font-semibold transition hover:bg-current/10" hrefLang={l}>
            {LANG_META[l].label}
          </Link>
        );
      })}
    </div>
  );
}

function NavItem({ item, solid }) {
  const { tr, lang } = useI18n();
  const r = resolveHref(item.link, lang);
  const kids = item.children || [];
  const cls = ({ isActive }) => `relative px-1 py-2 text-[15px] font-medium transition hover:text-brand ${isActive ? 'text-brand' : ''}`;
  const label = (
    <>
      {tr(item.label)}
      {kids.length > 0 && <ChevronDown className="ms-1 inline size-3.5 opacity-60" />}
    </>
  );
  return (
    <li className="group relative">
      {r && !r.external ? (
        <NavLink to={r.href} end={item.link === '/'} className={cls}>
          {label}
        </NavLink>
      ) : (
        <SmartLink to={item.link} className={cls({ isActive: false })}>
          {label}
        </SmartLink>
      )}
      {kids.length > 0 && (
        <div className="invisible absolute start-1/2 top-full z-50 pt-4 opacity-0 transition duration-200 group-hover:visible group-hover:opacity-100 ltr:-translate-x-1/2 rtl:translate-x-1/2">
          <ul className={`min-w-56 rounded-cms p-2 shadow-2xl ring-1 ring-black/5 ${solid ? 'bg-white text-body' : 'bg-white text-body'}`}>
            {kids.map((k) => (
              <li key={k.id}>
                <SmartLink to={k.link} className="block rounded-cms px-4 py-2.5 text-sm transition hover:bg-cream hover:text-brand">
                  {tr(k.label)}
                </SmartLink>
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}

export default function Header({ overlay }) {
  const { tr, t } = useI18n();
  const { settings, menus } = useSite();
  const h = settings.header || {};
  const items = menus.header || [];
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => setOpen(false), [pathname]);

  const transparent = overlay && h.transparentOnHero !== false && !scrolled && !open;
  const position = h.sticky === false ? 'absolute' : 'fixed';
  return (
    <header
      className={`${position} inset-x-0 top-0 z-50 transition-all duration-500 ${
        transparent ? 'bg-transparent text-white' : 'bg-white/95 text-body shadow-[0_1px_0_rgba(0,0,0,0.06)] backdrop-blur-md'
      }`}
    >
      <div className={`mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 transition-all md:px-8 ${transparent ? 'h-24' : 'h-20'}`}>
        <Logo light={transparent} />
        <nav className="hidden lg:block">
          <ul className="flex items-center gap-7">
            {items.map((it) => (
              <NavItem key={it.id} item={it} solid={!transparent} />
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          {h.showLangSwitch !== false && <LangSwitch className="hidden sm:flex" />}
          {h.ctaShow && tr(h.ctaLabel) && (
            <SmartLink to={h.ctaLink} className="hidden rounded-cms bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 md:inline-flex">
              {tr(h.ctaLabel)}
            </SmartLink>
          )}
          <button className="rounded-cms p-2 lg:hidden" onClick={() => setOpen((o) => !o)} aria-label={t('nav.menu')}>
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="max-h-[calc(100svh-5rem)] overflow-y-auto border-t border-black/5 bg-white text-body lg:hidden">
          <ul className="mx-auto max-w-7xl px-5 py-4">
            {items.map((it) => (
              <li key={it.id} className="border-b border-black/5 last:border-0">
                <SmartLink to={it.link} className="block py-3.5 text-lg font-medium">
                  {tr(it.label)}
                </SmartLink>
                {it.children?.length > 0 && (
                  <ul className="mb-3 ms-4 border-s border-brand/30 ps-4">
                    {it.children.map((k) => (
                      <li key={k.id}>
                        <SmartLink to={k.link} className="block py-2 opacity-75">
                          {tr(k.label)}
                        </SmartLink>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 pb-6">
            {h.showLangSwitch !== false && <LangSwitch />}
            {settings.contact?.phone && (
              <a href={`tel:${settings.contact.phone.replace(/\s/g, '')}`} className="flex items-center gap-2 text-sm font-semibold text-brand" dir="ltr">
                <Phone className="size-4" /> {settings.contact.phone}
              </a>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
