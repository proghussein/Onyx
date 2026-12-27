import { useEffect, useState } from 'react';
import { LayoutGrid, ChartColumn, ListOrdered, Quote, CircleHelp, Handshake, Star, Plus } from 'lucide-react';
import { useI18n } from '../lib/i18n.jsx';
import { Icon } from './icons.jsx';
import { SectionHeading, SmartLink, useInView, GRID_COLS } from './ui.jsx';
import { L, f, opt, COLUMNS, headingFields } from './fields.js';

/* -------------------------------- Features ------------------------------- */
function Features({ p }) {
  const { tr } = useI18n();
  const v = p.variant || 'cards';
  const card = {
    cards: 'rounded-cms bg-white p-8 text-body shadow-[0_10px_40px_-15px_rgba(0,0,0,0.15)] transition duration-500 hover:-translate-y-1.5 hover:shadow-[0_25px_50px_-20px_rgba(0,0,0,0.25)]',
    bordered: 'rounded-cms border border-current/15 p-8 transition duration-500 hover:border-brand',
    minimal: 'p-2',
  }[v];
  return (
    <>
      <SectionHeading p={p} />
      <div className={`grid gap-6 ${GRID_COLS[p.columns] || GRID_COLS[4]}`}>
        {(p.items || []).map((it, i) => {
          const inner = (
            <>
              <div className={`mb-6 grid size-14 place-items-center rounded-cms ${v === 'minimal' ? 'bg-brand/10 text-brand' : 'bg-brand text-white'}`}>
                <Icon name={it.icon} className="size-6" strokeWidth={1.6} />
              </div>
              <h3 className="font-heading text-xl">{tr(it.title)}</h3>
              <p className="mt-3 leading-relaxed opacity-70">{tr(it.text)}</p>
            </>
          );
          return it.link ? (
            <SmartLink key={i} to={it.link} className={`group block ${card}`}>
              {inner}
            </SmartLink>
          ) : (
            <div key={i} className={card}>
              {inner}
            </div>
          );
        })}
      </div>
    </>
  );
}
const features = {
  type: 'features',
  label: L('مميزات / خدمات', 'Features / services'),
  description: L('بطاقات بأيقونات وعناوين ونصوص', 'Icon cards with titles and text'),
  icon: LayoutGrid,
  category: 'content',
  fields: [
    ...headingFields(),
    f.select('columns', L('عدد الأعمدة', 'Columns'), COLUMNS([2, 3, 4])),
    f.select('variant', L('الشكل', 'Style'), [opt('cards', 'بطاقات', 'Cards'), opt('bordered', 'بإطار', 'Bordered'), opt('minimal', 'بسيط', 'Minimal')]),
    f.repeater('items', L('العناصر', 'Items'), [f.icon('icon', L('الأيقونة', 'Icon')), f.text('title', L('العنوان', 'Title')), f.textarea('text', L('النص', 'Text'), { rows: 2 }), f.link('link', L('رابط (اختياري)', 'Link (optional)'))], {
      itemLabel: 'title',
      newItem: () => ({ icon: 'gem', title: L('ميزة جديدة', 'New feature'), text: L('وصف مختصر', 'Short description') }),
    }),
  ],
  defaults: () => ({
    eyebrow: L('خدماتنا', 'Our services'),
    title: L('ماذا نقدم', 'What we offer'),
    subtitle: L('', ''),
    columns: '3',
    variant: 'cards',
    items: [
      { icon: 'gem', title: L('توريد الرخام', 'Marble supply'), text: L('أفضل الخامات المستوردة والمحلية.', 'The best imported and local stone.') },
      { icon: 'ruler', title: L('تصنيع حسب الطلب', 'Custom fabrication'), text: L('تقطيع وتشكيل بدقة عالية.', 'Precision cutting and shaping.') },
      { icon: 'hammer', title: L('تركيب احترافي', 'Expert installation'), text: L('فرق تركيب مدربة.', 'Trained installation crews.') },
    ],
  }),
  Component: Features,
};

/* ---------------------------------- Stats -------------------------------- */
function Counter({ value, run }) {
  const target = Number(value) || 0;
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!run) return;
    let raf;
    const start = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - start) / 1800);
      setN(Math.round(target * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, target]);
  return n.toLocaleString('en-US');
}
function Stats({ p }) {
  const { tr } = useI18n();
  const [ref, inView] = useInView({ threshold: 0.3 });
  const items = p.items || [];
  const divided = p.variant === 'divided';
  return (
    <div ref={ref}>
      <SectionHeading p={p} />
      <div className={`grid grid-cols-2 gap-y-10 ${items.length >= 4 ? 'lg:grid-cols-4' : items.length === 3 ? 'lg:grid-cols-3' : ''}`}>
        {items.map((it, i) => (
          <div key={i} className={`px-4 text-center ${divided && i > 0 ? 'lg:border-s lg:border-current/15' : ''}`}>
            <div className="font-heading text-4xl text-brand md:text-6xl" dir="ltr">
              {it.prefix}
              <Counter value={it.value} run={inView} />
              {it.suffix}
            </div>
            <div className="mt-3 text-sm font-medium uppercase tracking-wider opacity-75">{tr(it.label)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
const stats = {
  type: 'stats',
  label: L('أرقام وإحصائيات', 'Stats counter'),
  description: L('أرقام متحركة مثل سنوات الخبرة', 'Animated numbers like years of experience'),
  icon: ChartColumn,
  category: 'content',
  style: { bg: 'dark', paddingTop: 'md', paddingBottom: 'md' },
  fields: [
    f.text('eyebrow', L('عنوان صغير علوي', 'Eyebrow')),
    f.text('title', L('العنوان', 'Title')),
    f.select('variant', L('الشكل', 'Style'), [opt('plain', 'بسيط', 'Plain'), opt('divided', 'بفواصل', 'Divided')]),
    f.repeater('items', L('الأرقام', 'Numbers'), [f.number('value', L('الرقم', 'Number')), f.plain('prefix', L('قبل الرقم', 'Prefix')), f.plain('suffix', L('بعد الرقم', 'Suffix')), f.text('label', L('الوصف', 'Label'))], {
      itemLabel: 'label',
      newItem: () => ({ value: 100, suffix: '+', label: L('وصف', 'Label') }),
    }),
  ],
  defaults: () => ({
    eyebrow: L('', ''),
    title: L('', ''),
    variant: 'divided',
    items: [
      { value: 20, suffix: '+', label: L('عامًا من الخبرة', 'Years of experience') },
      { value: 1500, suffix: '+', label: L('مشروع', 'Projects') },
      { value: 60, suffix: '+', label: L('نوع رخام', 'Stone types') },
      { value: 12, suffix: '', label: L('دولة', 'Countries') },
    ],
  }),
  Component: Stats,
};

/* ---------------------------------- Steps -------------------------------- */
function Steps({ p }) {
  const { tr } = useI18n();
  const items = p.items || [];
  return (
    <>
      <SectionHeading p={p} />
      <div className={`relative grid gap-10 ${GRID_COLS[Math.min(items.length, 4)] || GRID_COLS[4]}`}>
        <div className="absolute inset-x-[12%] top-8 hidden h-px bg-brand/30 lg:block" />
        {items.map((it, i) => (
          <div key={i} className="relative text-center">
            <div className="relative mx-auto grid size-16 place-items-center rounded-full border border-brand/40 bg-white text-brand shadow-sm">
              <Icon name={it.icon} className="size-6" strokeWidth={1.6} />
              <span className="absolute -end-1 -top-1 grid size-6 place-items-center rounded-full bg-brand text-[11px] font-bold text-white">{i + 1}</span>
            </div>
            <h3 className="mt-6 font-heading text-xl">{tr(it.title)}</h3>
            <p className="mx-auto mt-3 max-w-xs leading-relaxed opacity-70">{tr(it.text)}</p>
          </div>
        ))}
      </div>
    </>
  );
}
const steps = {
  type: 'steps',
  label: L('خطوات العمل', 'Process steps'),
  description: L('مراحل العمل بالترتيب', 'Your process, step by step'),
  icon: ListOrdered,
  category: 'content',
  fields: [
    ...headingFields(),
    f.repeater('items', L('الخطوات', 'Steps'), [f.icon('icon', L('الأيقونة', 'Icon')), f.text('title', L('العنوان', 'Title')), f.textarea('text', L('النص', 'Text'), { rows: 2 })], {
      itemLabel: 'title',
      newItem: () => ({ icon: 'check', title: L('خطوة', 'Step'), text: L('', '') }),
    }),
  ],
  defaults: () => ({
    eyebrow: L('كيف نعمل', 'How we work'),
    title: L('خطوات بسيطة', 'Simple steps'),
    subtitle: L('', ''),
    items: [
      { icon: 'idea', title: L('الاستشارة', 'Consultation'), text: L('نفهم احتياجاتك.', 'We understand your needs.') },
      { icon: 'ruler', title: L('القياس', 'Measuring'), text: L('زيارة الموقع وأخذ المقاسات.', 'Site visit and measurements.') },
      { icon: 'factory', title: L('التصنيع', 'Fabrication'), text: L('تقطيع وتشطيب.', 'Cutting and finishing.') },
      { icon: 'hammer', title: L('التركيب', 'Installation'), text: L('تركيب وتسليم.', 'Installation and handover.') },
    ],
  }),
  Component: Steps,
};

/* ------------------------------ Testimonials ----------------------------- */
function Testimonials({ p }) {
  const { tr } = useI18n();
  return (
    <>
      <SectionHeading p={p} />
      <div className={`grid gap-6 ${GRID_COLS[p.columns] || GRID_COLS[3]}`}>
        {(p.items || []).map((it, i) => (
          <figure key={i} className="flex flex-col rounded-cms bg-white p-8 text-body shadow-[0_10px_40px_-15px_rgba(0,0,0,0.15)]">
            <Quote className="size-9 text-brand/40 rtl:-scale-x-100" />
            <div className="mt-4 flex gap-0.5 text-brand">
              {Array.from({ length: Number(it.rating) || 0 }).map((_, k) => (
                <Star key={k} className="size-4 fill-current" />
              ))}
            </div>
            <blockquote className="mt-4 flex-1 text-lg leading-relaxed">{tr(it.quote)}</blockquote>
            <figcaption className="mt-8 flex items-center gap-4 border-t border-black/5 pt-6">
              {it.avatar ? (
                <img src={it.avatar} alt="" className="size-12 rounded-full object-cover" />
              ) : (
                <div className="grid size-12 place-items-center rounded-full bg-brand/15 font-heading text-lg text-brand">{tr(it.name).charAt(0)}</div>
              )}
              <div>
                <div className="font-semibold">{tr(it.name)}</div>
                <div className="text-sm opacity-60">{tr(it.role)}</div>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
const testimonials = {
  type: 'testimonials',
  label: L('آراء العملاء', 'Testimonials'),
  description: L('تقييمات وآراء عملائك', 'Quotes and ratings from clients'),
  icon: Quote,
  category: 'content',
  fields: [
    ...headingFields(),
    f.select('columns', L('عدد الأعمدة', 'Columns'), COLUMNS([1, 2, 3])),
    f.repeater(
      'items',
      L('الآراء', 'Testimonials'),
      [f.textarea('quote', L('الرأي', 'Quote')), f.text('name', L('الاسم', 'Name')), f.text('role', L('الصفة', 'Role')), f.image('avatar', L('الصورة', 'Photo')), f.number('rating', L('التقييم (1-5)', 'Rating (1-5)'), { min: 0, max: 5 })],
      { itemLabel: 'name', newItem: () => ({ quote: L('رأي العميل', 'Client quote'), name: L('اسم العميل', 'Client name'), role: L('', ''), rating: 5 }) },
    ),
  ],
  defaults: () => ({
    eyebrow: L('آراء العملاء', 'Testimonials'),
    title: L('ماذا يقول عملاؤنا', 'What our clients say'),
    subtitle: L('', ''),
    columns: '3',
    items: [
      { quote: L('خدمة ممتازة وجودة عالية.', 'Excellent service and quality.'), name: L('أحمد', 'Ahmed'), role: L('عميل', 'Client'), rating: 5 },
      { quote: L('التزام بالمواعيد ونتيجة رائعة.', 'On time with a stunning result.'), name: L('منى', 'Mona'), role: L('مصممة', 'Designer'), rating: 5 },
      { quote: L('أنصح بالتعامل معهم بشدة.', 'Highly recommended.'), name: L('كريم', 'Karim'), role: L('مقاول', 'Contractor'), rating: 5 },
    ],
  }),
  Component: Testimonials,
};

/* ----------------------------------- FAQ --------------------------------- */
function Faq({ p }) {
  const { tr } = useI18n();
  const split = p.layout === 'split';
  const list = (
    <div className="divide-y divide-current/10 border-y border-current/10">
      {(p.items || []).map((it, i) => (
        <details key={i} className="group py-5" open={i === 0}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-semibold [&::-webkit-details-marker]:hidden">
            {tr(it.q)}
            <span className="grid size-8 shrink-0 place-items-center rounded-full border border-current/20 transition group-open:rotate-45 group-open:border-brand group-open:bg-brand group-open:text-white">
              <Plus className="size-4" />
            </span>
          </summary>
          <p className="mt-4 max-w-3xl leading-relaxed opacity-75">{tr(it.a)}</p>
        </details>
      ))}
    </div>
  );
  if (!split)
    return (
      <div className="mx-auto max-w-3xl">
        <SectionHeading p={p} />
        {list}
      </div>
    );
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr]">
      <SectionHeading p={p} align="start" className="mb-0!" />
      {list}
    </div>
  );
}
const faq = {
  type: 'faq',
  label: L('الأسئلة الشائعة', 'FAQ'),
  description: L('أسئلة وأجوبة قابلة للطي', 'Collapsible questions and answers'),
  icon: CircleHelp,
  category: 'content',
  fields: [
    ...headingFields(),
    f.select('layout', L('التخطيط', 'Layout'), [opt('single', 'عمود واحد', 'Single column'), opt('split', 'عنوان بجانب الأسئلة', 'Heading beside questions')]),
    f.repeater('items', L('الأسئلة', 'Questions'), [f.text('q', L('السؤال', 'Question')), f.textarea('a', L('الإجابة', 'Answer'))], { itemLabel: 'q', newItem: () => ({ q: L('سؤال جديد؟', 'New question?'), a: L('الإجابة', 'Answer') }) }),
  ],
  defaults: () => ({ eyebrow: L('', ''), title: L('الأسئلة الشائعة', 'Frequently asked questions'), subtitle: L('', ''), layout: 'single', items: [{ q: L('سؤال؟', 'Question?'), a: L('إجابة.', 'Answer.') }] }),
  Component: Faq,
};

/* ---------------------------------- Logos -------------------------------- */
function Logos({ p }) {
  const { tr } = useI18n();
  return (
    <>
      {tr(p.title) && <p className="mb-10 text-center text-sm font-semibold uppercase tracking-[0.25em] opacity-60">{tr(p.title)}</p>}
      <div className={`grid items-center gap-8 ${GRID_COLS[p.columns] || GRID_COLS[6]}`}>
        {(p.items || []).map((it, i) => {
          const content = it.image ? (
            <img src={it.image} alt={tr(it.name)} className={`mx-auto max-h-14 w-auto object-contain transition ${p.grayscale ? 'opacity-60 grayscale hover:opacity-100 hover:grayscale-0' : ''}`} />
          ) : (
            <div className="text-center font-heading text-xl tracking-wide opacity-50 transition hover:opacity-100">{tr(it.name)}</div>
          );
          return it.link ? (
            <SmartLink key={i} to={it.link}>
              {content}
            </SmartLink>
          ) : (
            <div key={i}>{content}</div>
          );
        })}
      </div>
    </>
  );
}
const logos = {
  type: 'logos',
  label: L('شعارات العملاء', 'Client logos'),
  description: L('شعارات العملاء والشركاء', 'Logos of clients and partners'),
  icon: Handshake,
  category: 'media',
  style: { paddingTop: 'md', paddingBottom: 'md' },
  fields: [
    f.text('title', L('العنوان', 'Title')),
    f.select('columns', L('عدد الأعمدة', 'Columns'), COLUMNS([3, 4, 5, 6])),
    f.bool('grayscale', L('أبيض وأسود', 'Grayscale')),
    f.repeater('items', L('الشعارات', 'Logos'), [f.image('image', L('الشعار', 'Logo')), f.text('name', L('الاسم', 'Name')), f.link('link', L('الرابط', 'Link'))], { itemLabel: 'name', newItem: () => ({ image: '', name: L('شريك', 'Partner') }) }),
  ],
  defaults: () => ({ title: L('شركاء النجاح', 'Trusted by'), columns: '6', grayscale: true, items: ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta'].map((n) => ({ image: '', name: L(n, n), link: '' })) }),
  Component: Logos,
};

export default [features, stats, steps, testimonials, faq, logos];
