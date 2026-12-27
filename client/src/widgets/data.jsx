import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Boxes, Mail, Contact, Puzzle, ArrowRight, ArrowUpRight, Phone, MapPin, Clock, Send, CircleCheck, LoaderCircle } from 'lucide-react';
import { useI18n, tr as trFn } from '../lib/i18n.jsx';
import { get, post, errMsg } from '../lib/api.js';
import { fieldDisplay, entryPath, whatsappUrl } from '../lib/content.js';
import { useSite } from '../site/SiteContext.jsx';
import { SectionHeading, SmartLink, Btn, GRID_COLS, Placeholder } from './ui.jsx';
import { SOCIAL } from './icons.jsx';
import { L, f, opt, COLUMNS, headingFields } from './fields.js';
import { BlockList } from './BlockRenderer.jsx';

/* ------------------------------ Collection grid -------------------------- */
export function EntryCard({ entry, collection, style = 'overlay' }) {
  const { lang } = useI18n();
  const subField = collection?.fields?.find((x) => x.key === collection?.options?.subtitleField);
  const subtitle = subField ? fieldDisplay(subField, entry.data?.[subField.key], lang) : '';
  const linkable = collection?.options?.detailPage !== false;
  const title = trFn(entry.title, lang);
  const Wrap = ({ children, className }) =>
    linkable ? (
      <SmartLink to={entryPath(collection.slug, entry.slug)} className={className}>
        {children}
      </SmartLink>
    ) : (
      <div className={className}>{children}</div>
    );

  if (style === 'classic')
    return (
      <Wrap className="group block">
        <div className="overflow-hidden rounded-cms bg-current/5">
          {entry.cover && <img src={entry.cover} alt={title} loading="lazy" className="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-105" />}
        </div>
        <div className="mt-5 flex items-start justify-between gap-4">
          <div>
            {subtitle && <div className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-brand">{subtitle}</div>}
            <h3 className="font-heading text-xl leading-snug md:text-2xl">{title}</h3>
          </div>
          {linkable && <ArrowUpRight className="mt-1 size-5 shrink-0 opacity-40 transition group-hover:text-brand group-hover:opacity-100 rtl:-scale-x-100" />}
        </div>
      </Wrap>
    );
  return (
    <Wrap className="group relative block overflow-hidden rounded-cms bg-ink">
      {entry.cover && <img src={entry.cover} alt={title} loading="lazy" className="aspect-[4/5] w-full object-cover transition duration-[1.2s] group-hover:scale-110" />}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-6 text-white">
        {subtitle && <div className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-brand">{subtitle}</div>}
        <h3 className="font-heading text-2xl">{title}</h3>
        <div className="mt-3 h-px w-10 bg-brand transition-all duration-500 group-hover:w-24" />
      </div>
    </Wrap>
  );
}

function CollectionGrid({ p }) {
  const { tr, t } = useI18n();
  const { collections } = useSite();
  const col = collections.find((c) => c.slug === p.collection);
  const [filter, setFilter] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: ['entries', p.collection, p.limit, p.onlyFeatured, p.sort],
    queryFn: () => get(`/public/collections/${p.collection}/entries`, { limit: p.limit || 12, featured: p.onlyFeatured ? 1 : undefined, sort: p.sort === 'manual' ? undefined : p.sort }),
    enabled: !!col,
  });
  const filterField = col?.fields?.find((x) => x.key === col?.options?.filterField && x.type === 'select');
  const items = useMemo(() => (data?.items || []).filter((e) => !filter || e.data?.[filterField?.key] === filter), [data, filter, filterField]);

  if (!p.collection || !col) return <Placeholder>{t('widget.chooseCollection')}</Placeholder>;
  return (
    <>
      <SectionHeading p={p} />
      {p.showFilter && filterField && (
        <div className="mb-10 flex flex-wrap justify-center gap-2">
          {[{ value: '', label: L('الكل', 'All') }, ...(filterField.options || [])].map((o) => (
            <button
              key={o.value}
              onClick={() => setFilter(o.value)}
              className={`rounded-full border px-5 py-2 text-sm font-medium transition ${filter === o.value ? 'border-brand bg-brand text-white' : 'border-current/15 hover:border-brand hover:text-brand'}`}
            >
              {tr(o.label)}
            </button>
          ))}
        </div>
      )}
      {isLoading ? (
        <div className={`grid gap-6 ${GRID_COLS[p.columns] || GRID_COLS[3]}`}>
          {Array.from({ length: Math.min(p.limit || 3, 6) }).map((_, i) => (
            <div key={i} className="aspect-[4/5] animate-pulse rounded-cms bg-current/10" />
          ))}
        </div>
      ) : items.length ? (
        <div className={`grid gap-x-6 gap-y-10 ${GRID_COLS[p.columns] || GRID_COLS[3]}`}>
          {items.map((e) => (
            <EntryCard key={e.id} entry={e} collection={col} style={p.cardStyle} />
          ))}
        </div>
      ) : (
        <Placeholder>{t('widget.noItems')}</Placeholder>
      )}
      {tr(p.buttonLabel) && (
        <div className="mt-14 text-center">
          <Btn to={p.buttonLink} label={tr(p.buttonLabel)} variant="dark" icon={ArrowRight} />
        </div>
      )}
    </>
  );
}
const collectionGrid = {
  type: 'collectionGrid',
  label: L('عرض مجموعة (منتجات/مشاريع)', 'Collection grid'),
  description: L('يعرض المنتجات أو المشاريع أو أي مجموعة تلقائيًا', 'Automatically lists products, projects or any collection'),
  icon: Boxes,
  category: 'collections',
  fields: [
    ...headingFields(),
    f.collection('collection', L('المجموعة', 'Collection')),
    f.number('limit', L('عدد العناصر', 'Number of items'), { min: 1, max: 100 }),
    f.select('columns', L('عدد الأعمدة', 'Columns'), COLUMNS([2, 3, 4])),
    f.bool('onlyFeatured', L('المميز فقط', 'Featured only')),
    f.bool('showFilter', L('إظهار أزرار التصفية', 'Show filter buttons')),
    f.select('cardStyle', L('شكل البطاقة', 'Card style'), [opt('overlay', 'نص فوق الصورة', 'Text over image'), opt('classic', 'نص أسفل الصورة', 'Text below image')]),
    f.select('sort', L('الترتيب', 'Sorting'), [opt('manual', 'يدوي', 'Manual'), opt('newest', 'الأحدث', 'Newest'), opt('oldest', 'الأقدم', 'Oldest')]),
    f.text('buttonLabel', L('نص زر "عرض الكل"', '"View all" button label')),
    f.link('buttonLink', L('رابط الزر', 'Button link')),
  ],
  defaults: () => ({ eyebrow: L('', ''), title: L('منتجاتنا', 'Our products'), subtitle: L('', ''), collection: 'products', limit: 6, columns: '3', onlyFeatured: false, showFilter: false, cardStyle: 'overlay', sort: 'manual', buttonLabel: L('', ''), buttonLink: '' }),
  Component: CollectionGrid,
};

/* ------------------------------- Contact form ---------------------------- */
const INPUT = 'w-full rounded-cms border border-black/10 bg-white px-4 py-3.5 text-body outline-none transition placeholder:text-black/35 focus:border-brand focus:ring-4 focus:ring-brand/15';
function ContactForm({ p, editMode }) {
  const { tr, t, lang } = useI18n();
  const [values, setValues] = useState({});
  const [state, setState] = useState({ status: 'idle', error: '' });
  const fields = p.fields || [];
  const submit = async (e) => {
    e.preventDefault();
    if (editMode) return;
    setState({ status: 'sending', error: '' });
    try {
      const fd = new FormData(e.currentTarget);
      const body = Object.fromEntries(fd.entries());
      // Use the field labels as keys so messages are readable in the inbox
      const payload = { _page: window.location.pathname, _hp: body._hp, _lang: lang };
      for (const fl of fields) payload[trFn(fl.label, 'en') || fl.name] = body[fl.name] ?? '';
      await post(`/public/forms/${encodeURIComponent(p.formName || 'contact')}`, payload);
      setState({ status: 'sent', error: '' });
      setValues({});
    } catch (err) {
      setState({ status: 'error', error: errMsg(err) });
    }
  };
  const card = p.variant !== 'plain';
  if (state.status === 'sent')
    return (
      <div className={`mx-auto max-w-2xl rounded-cms p-12 text-center ${card ? 'bg-white text-body shadow-xl' : ''}`}>
        <CircleCheck className="mx-auto size-14 text-brand" strokeWidth={1.4} />
        <p className="mt-6 font-heading text-2xl">{tr(p.successMessage) || t('form.thanks')}</p>
        <button className="mt-6 text-sm text-brand underline" onClick={() => setState({ status: 'idle', error: '' })}>
          {t('form.again')}
        </button>
      </div>
    );
  return (
    <>
      <SectionHeading p={p} />
      <form onSubmit={submit} className={`grid gap-5 sm:grid-cols-2 ${card ? 'rounded-cms bg-white p-6 text-body shadow-[0_20px_60px_-25px_rgba(0,0,0,0.25)] md:p-10' : ''}`}>
        <input type="text" name="_hp" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
        {fields.map((fl, i) => {
          const name = fl.name || `field_${i}`;
          const label = tr(fl.label);
          const common = { name, required: !!fl.required, placeholder: label, value: values[name] || '', onChange: (e) => setValues((v) => ({ ...v, [name]: e.target.value })), className: INPUT };
          const span = fl.width === 'half' ? '' : 'sm:col-span-2';
          let input;
          if (fl.type === 'textarea') input = <textarea rows={5} {...common} />;
          else if (fl.type === 'select')
            input = (
              <select {...common}>
                <option value="">{label}</option>
                {tr(fl.options)
                  .split('\n')
                  .map((o) => o.trim())
                  .filter(Boolean)
                  .map((o) => (
                    <option key={o}>{o}</option>
                  ))}
              </select>
            );
          else input = <input type={['email', 'tel', 'number', 'date'].includes(fl.type) ? fl.type : 'text'} dir={fl.type === 'tel' || fl.type === 'email' ? 'ltr' : undefined} {...common} />;
          return (
            <label key={i} className={`block ${span}`}>
              <span className="mb-2 block text-sm font-medium">
                {label}
                {fl.required && <span className="text-brand"> *</span>}
              </span>
              {input}
            </label>
          );
        })}
        {state.status === 'error' && <p className="text-sm text-red-600 sm:col-span-2">{state.error}</p>}
        <div className="sm:col-span-2">
          <button disabled={state.status === 'sending'} className="inline-flex items-center gap-2 rounded-cms bg-brand px-8 py-4 font-semibold text-white transition hover:brightness-110 disabled:opacity-60">
            {state.status === 'sending' ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4 rtl:-scale-x-100" />}
            {tr(p.submitLabel) || t('form.send')}
          </button>
        </div>
      </form>
    </>
  );
}
const contactForm = {
  type: 'contactForm',
  label: L('نموذج تواصل', 'Contact form'),
  description: L('نموذج بحقول قابلة للتخصيص تصل رسائله للوحة التحكم', 'Custom form — submissions arrive in your inbox'),
  icon: Mail,
  category: 'forms',
  fields: [
    ...headingFields(),
    f.plain('formName', L('اسم النموذج (للتصنيف في الرسائل)', 'Form name (to group messages)')),
    f.repeater(
      'fields',
      L('حقول النموذج', 'Form fields'),
      [
        f.plain('name', L('المعرّف (بالإنجليزية)', 'Key (English)')),
        f.text('label', L('اسم الحقل', 'Label')),
        f.select('type', L('النوع', 'Type'), [opt('text', 'نص', 'Text'), opt('email', 'بريد إلكتروني', 'Email'), opt('tel', 'هاتف', 'Phone'), opt('number', 'رقم', 'Number'), opt('date', 'تاريخ', 'Date'), opt('textarea', 'نص طويل', 'Long text'), opt('select', 'قائمة اختيار', 'Dropdown')]),
        f.textarea('options', L('الاختيارات (كل اختيار في سطر)', 'Options (one per line)'), { show: (x) => x.type === 'select' }),
        f.bool('required', L('إجباري', 'Required')),
        f.select('width', L('العرض', 'Width'), [opt('full', 'كامل', 'Full'), opt('half', 'نصف', 'Half')]),
      ],
      { itemLabel: 'label', newItem: () => ({ name: 'field', label: L('حقل جديد', 'New field'), type: 'text', required: false, width: 'full', options: L('', '') }) },
    ),
    f.text('submitLabel', L('نص زر الإرسال', 'Submit button label')),
    f.text('successMessage', L('رسالة النجاح', 'Success message')),
    f.select('variant', L('الشكل', 'Style'), [opt('card', 'بطاقة', 'Card'), opt('plain', 'بسيط', 'Plain')]),
  ],
  defaults: () => ({
    eyebrow: L('', ''),
    title: L('تواصل معنا', 'Contact us'),
    subtitle: L('', ''),
    formName: 'contact',
    submitLabel: L('إرسال', 'Send'),
    successMessage: L('شكرًا لك! تم استلام رسالتك.', 'Thank you! Your message has been received.'),
    variant: 'card',
    fields: [
      { name: 'name', label: L('الاسم', 'Name'), type: 'text', required: true, width: 'half', options: L('', '') },
      { name: 'phone', label: L('الهاتف', 'Phone'), type: 'tel', required: true, width: 'half', options: L('', '') },
      { name: 'message', label: L('الرسالة', 'Message'), type: 'textarea', required: true, width: 'full', options: L('', '') },
    ],
  }),
  Component: ContactForm,
};

/* ------------------------------- Contact info ---------------------------- */
function ContactInfo({ p }) {
  const { tr, t } = useI18n();
  const { settings } = useSite();
  const c = settings.contact || {};
  const wa = whatsappUrl(c.whatsapp);
  const items = [
    c.phone && { icon: Phone, label: t('contact.phone'), value: [c.phone, c.phone2].filter(Boolean).join(' · '), href: `tel:${c.phone.replace(/\s/g, '')}`, ltr: true },
    c.email && { icon: Mail, label: t('contact.email'), value: c.email, href: `mailto:${c.email}`, ltr: true },
    tr(c.address) && { icon: MapPin, label: t('contact.address'), value: tr(c.address) },
    tr(c.hours) && { icon: Clock, label: t('contact.hours'), value: tr(c.hours) },
  ].filter(Boolean);
  const mapSrc = p.mapEmbed || c.mapEmbed;
  return (
    <>
      <SectionHeading p={p} />
      <div className={`grid gap-8 ${p.showMap && mapSrc ? 'lg:grid-cols-[1fr_1.3fr]' : ''}`}>
        <div className="grid content-start gap-4">
          {items.map((it, i) => (
            <div key={i} className="flex items-start gap-5 rounded-cms border border-current/10 p-6">
              <span className="grid size-12 shrink-0 place-items-center rounded-cms bg-brand/10 text-brand">
                <it.icon className="size-5" />
              </span>
              <div>
                <div className="text-sm opacity-60">{it.label}</div>
                {it.href ? (
                  <a href={it.href} dir={it.ltr ? 'ltr' : undefined} className="mt-1 block text-lg font-semibold hover:text-brand">
                    {it.value}
                  </a>
                ) : (
                  <div className="mt-1 text-lg font-semibold">{it.value}</div>
                )}
              </div>
            </div>
          ))}
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-3 rounded-cms bg-[#25D366] px-6 py-4 font-semibold text-white transition hover:brightness-105">
              <SOCIAL.whatsapp className="size-5" /> {t('contact.whatsapp')}
            </a>
          )}
        </div>
        {p.showMap && mapSrc && <iframe src={mapSrc} title="map" loading="lazy" className="w-full rounded-cms border-0 grayscale-[30%]" style={{ minHeight: Number(p.mapHeight) || 420 }} />}
      </div>
    </>
  );
}
const contactInfo = {
  type: 'contactInfo',
  label: L('بيانات التواصل', 'Contact details'),
  description: L('الهاتف والبريد والعنوان والخريطة من الإعدادات', 'Phone, email, address and map from Settings'),
  icon: Contact,
  category: 'forms',
  fields: [
    ...headingFields(),
    f.bool('showMap', L('إظهار الخريطة', 'Show map')),
    f.plain('mapEmbed', L('رابط خريطة مختلف (اختياري)', 'Different map URL (optional)')),
    f.number('mapHeight', L('ارتفاع الخريطة', 'Map height'), { min: 250, max: 800 }),
  ],
  defaults: () => ({ eyebrow: L('', ''), title: L('بيانات التواصل', 'Contact details'), subtitle: L('', ''), showMap: true, mapEmbed: '', mapHeight: 420 }),
  Component: ContactInfo,
};

/* ----------------------------- Reusable widget --------------------------- */
function GlobalBlock({ p, depth = 0 }) {
  const { t } = useI18n();
  const { data } = useQuery({ queryKey: ['global', String(p.globalId)], queryFn: () => get(`/public/globals/${p.globalId}`), enabled: !!p.globalId });
  if (!p.globalId) return <Placeholder>{t('widget.chooseGlobal')}</Placeholder>;
  if (!data || depth > 3) return null;
  return <BlockList blocks={data.blocks} depth={depth + 1} />;
}
const globalBlock = {
  type: 'global',
  label: L('ويدجت قابل لإعادة الاستخدام', 'Reusable widget'),
  description: L('قسم محفوظ يُعدّل مرة واحدة ويظهر في عدة صفحات', 'A saved section — edit once, update everywhere'),
  icon: Puzzle,
  category: 'advanced',
  bare: true,
  fields: [f.global('globalId', L('الويدجت المحفوظ', 'Saved widget'))],
  defaults: () => ({ globalId: '' }),
  Component: GlobalBlock,
};

export default [collectionGrid, contactForm, contactInfo, globalBlock];
