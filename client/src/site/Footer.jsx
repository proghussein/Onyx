import { Phone, Mail, MapPin, ArrowUp } from 'lucide-react';
import { useI18n } from '../lib/i18n.jsx';
import { whatsappUrl } from '../lib/content.js';
import { useSite } from './SiteContext.jsx';
import { SmartLink } from '../widgets/ui.jsx';
import { SOCIAL } from '../widgets/icons.jsx';
import { Logo } from './Header.jsx';

export function SocialLinks({ className = '' }) {
  const { settings } = useSite();
  const s = settings.social || {};
  const list = Object.entries(SOCIAL).filter(([k]) => k !== 'whatsapp' && s[k]);
  if (!list.length) return null;
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {list.map(([k, Ico]) => (
        <a key={k} href={s[k]} target="_blank" rel="noopener noreferrer" aria-label={k} className="grid size-10 place-items-center rounded-full border border-white/15 transition hover:border-brand hover:bg-brand">
          <Ico className="size-4" />
        </a>
      ))}
    </div>
  );
}

export default function Footer() {
  const { tr, t } = useI18n();
  const { settings, menus } = useSite();
  const footer = settings.footer || {};
  const c = settings.contact || {};
  const columns = (menus.footer || []).filter((m) => m.children?.length);
  const loose = (menus.footer || []).filter((m) => !m.children?.length && m.link);
  const year = new Date().getFullYear();

  return (
    <footer className="relative bg-ink text-white/80">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand/60 to-transparent" />
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:px-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="text-white">
            <Logo light />
          </div>
          {tr(footer.about) && <p className="mt-6 max-w-sm leading-relaxed text-white/60">{tr(footer.about)}</p>}
          <SocialLinks className="mt-8" />
        </div>
        {[...columns, ...(loose.length ? [{ id: 'loose', label: { ar: 'روابط', en: 'Links' }, children: loose }] : [])].map((col) => (
          <div key={col.id} className="lg:col-span-2">
            <h4 className="mb-6 font-heading text-lg text-white">{tr(col.label)}</h4>
            <ul className="space-y-3">
              {col.children.map((it) => (
                <li key={it.id}>
                  <SmartLink to={it.link} className="text-white/60 transition hover:text-brand">
                    {tr(it.label)}
                  </SmartLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {footer.showContact !== false && (
          <div className="lg:col-span-4 lg:ms-auto">
            <h4 className="mb-6 font-heading text-lg text-white">{t('footer.contact')}</h4>
            <ul className="space-y-4">
              {c.phone && (
                <li className="flex items-center gap-3">
                  <Phone className="size-4 shrink-0 text-brand" />
                  <a href={`tel:${c.phone.replace(/\s/g, '')}`} dir="ltr" className="hover:text-brand">
                    {c.phone}
                  </a>
                </li>
              )}
              {c.email && (
                <li className="flex items-center gap-3">
                  <Mail className="size-4 shrink-0 text-brand" />
                  <a href={`mailto:${c.email}`} className="hover:text-brand">
                    {c.email}
                  </a>
                </li>
              )}
              {tr(c.address) && (
                <li className="flex items-start gap-3">
                  <MapPin className="mt-1 size-4 shrink-0 text-brand" />
                  <span>{tr(c.address)}</span>
                </li>
              )}
            </ul>
            {whatsappUrl(c.whatsapp) && (
              <a href={whatsappUrl(c.whatsapp)} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-2 rounded-cms bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-white">
                <SOCIAL.whatsapp className="size-4" /> {t('contact.whatsapp')}
              </a>
            )}
          </div>
        )}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-6 text-sm text-white/50 sm:flex-row md:px-8">
          <span>{tr(footer.copyright).replace('{year}', year)}</span>
          <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex items-center gap-2 hover:text-brand">
            {t('footer.top')} <ArrowUp className="size-4" />
          </button>
        </div>
      </div>
    </footer>
  );
}

export function WhatsAppFloat() {
  const { t } = useI18n();
  const { settings } = useSite();
  const url = whatsappUrl(settings.contact?.whatsapp);
  if (!settings.whatsappButton || !url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t('contact.whatsapp')}
      className="fixed bottom-6 end-6 z-40 grid size-14 place-items-center rounded-full bg-[#25D366] text-white shadow-xl shadow-black/20 transition hover:scale-110"
    >
      <SOCIAL.whatsapp className="size-7" />
      <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-[#25D366] opacity-30" />
    </a>
  );
}
