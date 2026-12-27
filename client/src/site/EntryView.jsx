import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, ArrowRight, Expand } from 'lucide-react';
import { get } from '../lib/api.js';
import { useI18n, tr } from '../lib/i18n.jsx';
import { fieldDisplay, whatsappUrl } from '../lib/content.js';
import { SmartLink, Btn, Lightbox, Eyebrow } from '../widgets/ui.jsx';
import { SOCIAL } from '../widgets/icons.jsx';
import { EntryCard } from '../widgets/data.jsx';
import { useSite, useMeta, useLayout } from './SiteContext.jsx';
import { SiteChrome, FullLoader } from './SiteLayout.jsx';
import NotFound from './NotFound.jsx';

/** Automatic detail page for any collection entry (product, project...). */
export default function EntryView() {
  const { collection, entry: entrySlug } = useParams();
  const { lang, t } = useI18n();
  const site = useSite();
  const { setOverlay } = useLayout();
  const col = site.collections.find((c) => c.slug === collection);
  const { data, isLoading, isError } = useQuery({
    queryKey: ['entry', collection, entrySlug],
    queryFn: () => get(`/public/collections/${collection}/entries/${encodeURIComponent(entrySlug)}`),
    enabled: !!col,
    retry: false,
  });
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState(null);
  useEffect(() => setOverlay(false), [setOverlay]);
  useEffect(() => setActive(0), [entrySlug]);

  const e = data?.entry;
  useMeta({ title: e ? tr(e.title, lang) : '', description: e ? tr(e.data?.summary, lang) : '' }, site.settings, lang);

  if (!col || isError) return <NotFound />;
  if (isLoading || !e) return <FullLoader />;

  const fields = col.fields || [];
  const images = [...new Set([e.cover, ...fields.filter((f) => f.type === 'gallery').flatMap((f) => e.data?.[f.key] || []), ...fields.filter((f) => f.type === 'image').map((f) => e.data?.[f.key])].filter(Boolean))];
  const specs = fields.filter((f) => f.showInSpecs !== false && !['richtext', 'gallery', 'image', 'textarea'].includes(f.type)).map((f) => [f, fieldDisplay(f, e.data?.[f.key], lang)]).filter(([, v]) => v);
  const summaries = fields.filter((f) => f.type === 'textarea').map((f) => tr(e.data?.[f.key], lang)).filter(Boolean);
  const rich = fields.filter((f) => f.type === 'richtext').map((f) => [f, tr(e.data?.[f.key], lang)]).filter(([, v]) => v);
  const listPage = col.options?.listPage || `/${col.slug}`;
  const entryCfg = site.settings.entry || {};
  const title = tr(e.title, lang);
  const wa = entryCfg.showWhatsapp !== false && whatsappUrl(site.settings.contact?.whatsapp, `${t('entry.waText')} ${title} — ${window.location.href}`);

  return (
    <SiteChrome>
      <div className="border-b border-black/5 bg-cream">
        <nav className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-5 py-4 text-sm md:px-8">
          <SmartLink to="/" className="opacity-60 hover:text-brand hover:opacity-100">
            {t('entry.home')}
          </SmartLink>
          <ChevronRight className="size-3.5 opacity-40 rtl:-scale-x-100" />
          <SmartLink to={listPage} className="opacity-60 hover:text-brand hover:opacity-100">
            {tr(col.name, lang)}
          </SmartLink>
          <ChevronRight className="size-3.5 opacity-40 rtl:-scale-x-100" />
          <span className="font-medium">{title}</span>
        </nav>
      </div>

      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-14 md:px-8 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:py-20">
        <div>
          <button onClick={() => setLightbox(active)} className="group relative block w-full overflow-hidden rounded-cms bg-cream">
            {images[active] && <img src={images[active]} alt={title} className="aspect-[4/3] w-full animate-fade-in object-cover" key={images[active]} />}
            <span className="absolute end-4 top-4 grid size-10 place-items-center rounded-full bg-white/90 text-ink opacity-0 shadow transition group-hover:opacity-100">
              <Expand className="size-4" />
            </span>
          </button>
          {images.length > 1 && (
            <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto">
              {images.map((src, i) => (
                <button key={src} onClick={() => setActive(i)} className={`shrink-0 overflow-hidden rounded-cms ring-2 transition ${i === active ? 'ring-brand' : 'ring-transparent opacity-60 hover:opacity-100'}`}>
                  <img src={src} alt="" className="h-20 w-28 object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <Eyebrow>{tr(col.name, lang)}</Eyebrow>
          <h1 className="font-heading text-4xl leading-tight md:text-5xl">{title}</h1>
          {summaries.map((s, i) => (
            <p key={i} className="mt-6 text-lg leading-relaxed opacity-75">
              {s}
            </p>
          ))}
          {specs.length > 0 && (
            <dl className="mt-10 divide-y divide-black/5 border-y border-black/5">
              {specs.map(([f, v]) => (
                <div key={f.key} className="grid grid-cols-[10rem_1fr] gap-4 py-4">
                  <dt className="text-sm opacity-55">{tr(f.label, lang)}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="mt-10 flex flex-wrap gap-4">
            <Btn to={`${entryCfg.quoteLink || '/contact'}`} label={t('entry.quote')} variant="primary" icon={ArrowRight} />
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-cms bg-[#25D366] px-7 py-3.5 text-sm font-semibold text-white transition hover:brightness-105">
                <SOCIAL.whatsapp className="size-4" /> {t('entry.whatsapp')}
              </a>
            )}
          </div>
        </div>
      </section>

      {rich.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pb-20 md:px-8">
          <div className="max-w-3xl">
            {rich.map(([f, html]) => (
              <div key={f.key} className="mb-10">
                <h2 className="mb-5 font-heading text-2xl">{tr(f.label, lang)}</h2>
                <div className="prose prose-lg prose-cms" dangerouslySetInnerHTML={{ __html: html }} />
              </div>
            ))}
          </div>
        </section>
      )}

      {entryCfg.showRelated !== false && data.related?.length > 0 && (
        <section className="bg-cream py-20">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <div className="mb-10 flex items-end justify-between gap-4">
              <h2 className="font-heading text-3xl md:text-4xl">{t('entry.related')}</h2>
              <SmartLink to={listPage} className="text-sm font-semibold text-brand hover:underline">
                {t('entry.viewAll')}
              </SmartLink>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {data.related.map((r) => (
                <EntryCard key={r.id} entry={r} collection={col} style="overlay" />
              ))}
            </div>
          </div>
        </section>
      )}
      <Lightbox images={images} index={lightbox} onClose={() => setLightbox(null)} onIndex={setLightbox} />
    </SiteChrome>
  );
}
