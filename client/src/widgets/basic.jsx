import { useEffect, useState } from 'react';
import { PanelTop, GalleryHorizontal, Heading, Type, Columns2, Megaphone, Space, Code, ChevronLeft, ChevronRight, ArrowRight, Check } from 'lucide-react';
import { useI18n } from '../lib/i18n.jsx';
import { Btn, Eyebrow } from './ui.jsx';
import { L, f, opt, ALIGN, BTN_VARIANTS } from './fields.js';

const HEIGHTS = { sm: 'min-h-[52vh]', md: 'min-h-[70vh]', lg: 'min-h-[86vh]', full: 'min-h-svh' };
const HEIGHT_OPTS = [opt('sm', 'صغير', 'Small'), opt('md', 'متوسط', 'Medium'), opt('lg', 'كبير', 'Large'), opt('full', 'ملء الشاشة', 'Full screen')];
const FULL = { container: 'full', paddingTop: 'none', paddingBottom: 'none', animation: 'none' };

/* --------------------------------- Hero ---------------------------------- */
function Hero({ p }) {
  const { tr } = useI18n();
  const center = p.align === 'center';
  return (
    <div className={`relative flex items-center overflow-hidden bg-ink text-white ${HEIGHTS[p.height] || HEIGHTS.lg}`}>
      {p.image && <img src={p.image} alt="" className="absolute inset-0 size-full animate-kenburns object-cover" />}
      <div className="absolute inset-0 bg-black" style={{ opacity: (p.overlay ?? 50) / 100 }} />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/50 to-transparent" />
      <div className={`relative mx-auto w-full max-w-7xl px-5 pb-16 pt-32 md:px-8 ${center ? 'text-center' : ''}`}>
        <div className={`max-w-3xl animate-fade-up ${center ? 'mx-auto' : ''}`}>
          <Eyebrow center={center}>{tr(p.eyebrow)}</Eyebrow>
          <h1 className="font-heading text-4xl leading-[1.15] sm:text-5xl md:text-6xl lg:text-7xl">{tr(p.title)}</h1>
          {tr(p.subtitle) && <p className="mt-6 text-lg leading-relaxed text-white/80 md:text-xl">{tr(p.subtitle)}</p>}
          {p.buttons?.length > 0 && (
            <div className={`mt-10 flex flex-wrap gap-4 ${center ? 'justify-center' : ''}`}>
              {p.buttons.map((b, i) => (
                <Btn key={i} to={b.link} label={tr(b.label)} variant={b.variant || (i ? 'outline' : 'primary')} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const hero = {
  type: 'hero',
  label: L('واجهة رئيسية (Hero)', 'Hero banner'),
  description: L('صورة كبيرة مع عنوان وأزرار', 'Large image with headline and buttons'),
  icon: PanelTop,
  category: 'hero',
  style: FULL,
  fields: [
    f.text('eyebrow', L('عنوان صغير علوي', 'Eyebrow')),
    f.text('title', L('العنوان الرئيسي', 'Headline')),
    f.textarea('subtitle', L('الوصف', 'Subtitle')),
    f.image('image', L('صورة الخلفية', 'Background image')),
    f.number('overlay', L('تعتيم الصورة %', 'Overlay %'), { min: 0, max: 95 }),
    f.select('height', L('الارتفاع', 'Height'), HEIGHT_OPTS),
    f.select('align', L('المحاذاة', 'Alignment'), ALIGN),
    f.repeater('buttons', L('الأزرار', 'Buttons'), [f.text('label', L('النص', 'Label')), f.link('link', L('الرابط', 'Link')), f.select('variant', L('الشكل', 'Style'), BTN_VARIANTS)], {
      itemLabel: 'label',
      max: 3,
      newItem: () => ({ label: L('زر جديد', 'New button'), link: '/contact', variant: 'primary' }),
    }),
  ],
  defaults: () => ({
    eyebrow: L('أونكس وورلد', 'Onyx World'),
    title: L('فخامة الحجر الطبيعي', 'The beauty of natural stone'),
    subtitle: L('اكتب هنا وصفًا قصيرًا وجذابًا.', 'Write a short, compelling description here.'),
    image: '/uploads/stone-nero.svg',
    overlay: 50,
    height: 'md',
    align: 'center',
    buttons: [{ label: L('تواصل معنا', 'Contact us'), link: '/contact', variant: 'primary' }],
  }),
  Component: Hero,
};

/* -------------------------------- Slider --------------------------------- */
function Slider({ p }) {
  const { tr } = useI18n();
  const slides = p.slides || [];
  const [i, setI] = useState(0);
  const n = slides.length;
  useEffect(() => {
    if (!p.autoplay || n < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), Math.max(2, Number(p.interval) || 6) * 1000);
    return () => clearInterval(t);
  }, [p.autoplay, p.interval, n]);
  useEffect(() => {
    if (i >= n) setI(0);
  }, [n, i]);
  if (!n) return null;
  const center = p.align === 'center';
  return (
    <div className={`relative overflow-hidden bg-ink text-white ${HEIGHTS[p.height] || HEIGHTS.full}`}>
      {slides.map((s, idx) => (
        <div key={idx} className={`absolute inset-0 transition-opacity duration-[1200ms] ${idx === i ? 'z-10 opacity-100' : 'z-0 opacity-0'}`} aria-hidden={idx !== i}>
          {s.image && <img src={s.image} alt="" className={`absolute inset-0 size-full object-cover ${idx === i ? 'animate-kenburns' : ''}`} />}
          <div className="absolute inset-0 bg-black" style={{ opacity: (p.overlay ?? 50) / 100 }} />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="relative flex h-full items-center">
            <div className={`mx-auto w-full max-w-7xl px-5 pb-24 pt-32 md:px-8 ${center ? 'text-center' : ''}`}>
              {idx === i && (
                <div className={`max-w-3xl animate-fade-up ${center ? 'mx-auto' : ''}`}>
                  <Eyebrow center={center}>{tr(s.eyebrow)}</Eyebrow>
                  <h1 className="font-heading text-4xl leading-[1.15] sm:text-5xl md:text-6xl lg:text-7xl">{tr(s.title)}</h1>
                  {tr(s.subtitle) && <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/80 md:text-xl">{tr(s.subtitle)}</p>}
                  <div className={`mt-10 flex flex-wrap gap-4 ${center ? 'justify-center' : ''}`}>
                    <Btn to={s.buttonLink} label={tr(s.buttonLabel)} variant="primary" icon={ArrowRight} />
                    <Btn to={s.button2Link} label={tr(s.button2Label)} variant="outline" />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
      {n > 1 && (
        <div className="absolute inset-x-0 bottom-8 z-20">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-5 md:px-8">
            <div className="flex gap-2">
              {slides.map((_, idx) => (
                <button key={idx} onClick={() => setI(idx)} aria-label={`Slide ${idx + 1}`} className={`h-1 rounded-full transition-all duration-500 ${idx === i ? 'w-12 bg-brand' : 'w-6 bg-white/40 hover:bg-white/70'}`} />
              ))}
            </div>
            <div className="flex items-center gap-3 text-sm text-white/70">
              <span className="font-heading text-lg text-white">{String(i + 1).padStart(2, '0')}</span>/ {String(n).padStart(2, '0')}
              <button onClick={() => setI((i - 1 + n) % n)} className="ms-3 rounded-full border border-white/30 p-2.5 hover:bg-white hover:text-ink" aria-label="Previous">
                <ChevronLeft className="size-4 rtl:-scale-x-100" />
              </button>
              <button onClick={() => setI((i + 1) % n)} className="rounded-full border border-white/30 p-2.5 hover:bg-white hover:text-ink" aria-label="Next">
                <ChevronRight className="size-4 rtl:-scale-x-100" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const slider = {
  type: 'slider',
  label: L('سلايدر صور', 'Hero slider'),
  description: L('شرائح متحركة بعناوين وأزرار', 'Rotating slides with headlines and buttons'),
  icon: GalleryHorizontal,
  category: 'hero',
  style: FULL,
  fields: [
    f.repeater(
      'slides',
      L('الشرائح', 'Slides'),
      [
        f.image('image', L('الصورة', 'Image')),
        f.text('eyebrow', L('عنوان صغير', 'Eyebrow')),
        f.text('title', L('العنوان', 'Title')),
        f.textarea('subtitle', L('الوصف', 'Subtitle'), { rows: 2 }),
        f.text('buttonLabel', L('نص الزر الأول', 'Button 1 label')),
        f.link('buttonLink', L('رابط الزر الأول', 'Button 1 link')),
        f.text('button2Label', L('نص الزر الثاني', 'Button 2 label')),
        f.link('button2Link', L('رابط الزر الثاني', 'Button 2 link')),
      ],
      { itemLabel: 'title', newItem: () => ({ image: '/uploads/stone-carrara.svg', title: L('شريحة جديدة', 'New slide'), subtitle: L('', ''), buttonLabel: L('', ''), button2Label: L('', '') }) },
    ),
    f.bool('autoplay', L('تشغيل تلقائي', 'Autoplay')),
    f.number('interval', L('مدة كل شريحة (ثانية)', 'Seconds per slide'), { min: 2, max: 30, show: (p) => p.autoplay }),
    f.select('height', L('الارتفاع', 'Height'), HEIGHT_OPTS),
    f.number('overlay', L('تعتيم الصور %', 'Overlay %'), { min: 0, max: 95 }),
    f.select('align', L('المحاذاة', 'Alignment'), ALIGN),
  ],
  defaults: () => ({
    slides: [
      { image: '/uploads/stone-nero.svg', eyebrow: L('مرحبًا', 'Welcome'), title: L('الشريحة الأولى', 'First slide'), subtitle: L('وصف الشريحة', 'Slide description'), buttonLabel: L('اكتشف', 'Discover'), buttonLink: '/products', button2Label: L('', ''), button2Link: '' },
      { image: '/uploads/stone-calacatta.svg', eyebrow: L('', ''), title: L('الشريحة الثانية', 'Second slide'), subtitle: L('', ''), buttonLabel: L('', ''), buttonLink: '', button2Label: L('', ''), button2Link: '' },
    ],
    autoplay: true,
    interval: 6,
    height: 'lg',
    overlay: 50,
    align: 'start',
  }),
  Component: Slider,
};

/* -------------------------------- Heading -------------------------------- */
const SIZES = { md: 'text-3xl md:text-4xl', lg: 'text-3xl md:text-5xl', xl: 'text-4xl md:text-7xl' };
function HeadingW({ p }) {
  const { tr } = useI18n();
  const center = p.align !== 'start';
  const Tag = p.tag || 'h2';
  return (
    <div className={`max-w-4xl ${center ? 'mx-auto text-center' : ''}`}>
      <Eyebrow center={center}>{tr(p.eyebrow)}</Eyebrow>
      <Tag className={`font-heading leading-tight ${SIZES[p.size] || SIZES.lg}`}>{tr(p.title)}</Tag>
      {p.divider && <div className={`mt-6 h-0.5 w-16 bg-brand ${center ? 'mx-auto' : ''}`} />}
      {tr(p.subtitle) && <p className="mt-5 text-lg leading-relaxed opacity-70">{tr(p.subtitle)}</p>}
    </div>
  );
}
const heading = {
  type: 'heading',
  label: L('عنوان قسم', 'Section heading'),
  description: L('عنوان ووصف بمحاذاة قابلة للتحكم', 'Heading with optional subtitle'),
  icon: Heading,
  category: 'content',
  style: { paddingTop: 'md', paddingBottom: 'sm' },
  fields: [
    f.text('eyebrow', L('عنوان صغير علوي', 'Eyebrow')),
    f.text('title', L('العنوان', 'Title')),
    f.textarea('subtitle', L('الوصف', 'Subtitle')),
    f.select('tag', L('مستوى العنوان (SEO)', 'Heading level (SEO)'), [opt('h1', 'H1', 'H1'), opt('h2', 'H2', 'H2'), opt('h3', 'H3', 'H3')]),
    f.select('size', L('الحجم', 'Size'), [opt('md', 'متوسط', 'Medium'), opt('lg', 'كبير', 'Large'), opt('xl', 'ضخم', 'Huge')]),
    f.select('align', L('المحاذاة', 'Alignment'), ALIGN),
    f.bool('divider', L('خط زخرفي', 'Decorative line')),
  ],
  defaults: () => ({ eyebrow: L('', ''), title: L('عنوان جديد', 'New heading'), subtitle: L('', ''), tag: 'h2', size: 'lg', align: 'center', divider: true }),
  Component: HeadingW,
};

/* ------------------------------- Rich text ------------------------------- */
const WIDTHS = { narrow: 'max-w-2xl', normal: 'max-w-3xl', wide: 'max-w-5xl', full: 'max-w-none' };
function RichText({ p, block }) {
  const { tr } = useI18n();
  const center = block?.style?.textAlign === 'center';
  return <div className={`prose prose-lg prose-cms ${WIDTHS[p.width] || WIDTHS.normal} ${center ? 'mx-auto' : ''}`} dangerouslySetInnerHTML={{ __html: tr(p.content) }} />;
}
const richText = {
  type: 'richText',
  label: L('نص منسق', 'Rich text'),
  description: L('فقرات وعناوين وقوائم وروابط', 'Paragraphs, headings, lists and links'),
  icon: Type,
  category: 'content',
  style: { paddingTop: 'md', paddingBottom: 'md' },
  fields: [f.rich('content', L('المحتوى', 'Content')), f.select('width', L('عرض النص', 'Text width'), [opt('narrow', 'ضيق', 'Narrow'), opt('normal', 'عادي', 'Normal'), opt('wide', 'عريض', 'Wide'), opt('full', 'كامل', 'Full')])],
  defaults: () => ({ content: L('<h2>عنوان</h2><p>اكتب المحتوى هنا...</p>', '<h2>Heading</h2><p>Write your content here...</p>'), width: 'normal' }),
  Component: RichText,
};

/* ------------------------------ Image + text ----------------------------- */
function ImageText({ p }) {
  const { tr } = useI18n();
  const end = p.imagePosition === 'end';
  return (
    <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
      <div className={`relative ${end ? 'lg:order-2' : ''}`}>
        <div className="overflow-hidden rounded-cms">{p.image ? <img src={p.image} alt={tr(p.title)} className="aspect-[4/5] w-full object-cover transition duration-700 hover:scale-105 sm:aspect-[5/4] lg:aspect-[4/5]" /> : <div className="aspect-[4/5] bg-current/10" />}</div>
        <div className={`absolute -bottom-5 hidden h-2/3 w-2/3 rounded-cms border-2 border-brand/40 lg:block ${end ? '-end-5' : '-start-5'} -z-10`} />
        {p.badgeValue && (
          <div className={`absolute -bottom-8 ${end ? 'start-6 lg:-start-8' : 'end-6 lg:-end-8'} rounded-cms bg-brand px-7 py-6 text-white shadow-2xl`}>
            <div className="font-heading text-4xl md:text-5xl" dir="ltr">{p.badgeValue}</div>
            <div className="mt-1 text-sm text-white/85">{tr(p.badgeLabel)}</div>
          </div>
        )}
      </div>
      <div>
        <Eyebrow>{tr(p.eyebrow)}</Eyebrow>
        {tr(p.title) && <h2 className="font-heading text-3xl leading-tight md:text-5xl">{tr(p.title)}</h2>}
        <div className="prose prose-lg prose-cms mt-6 opacity-80" dangerouslySetInnerHTML={{ __html: tr(p.content) }} />
        {p.bullets?.length > 0 && (
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {p.bullets.map((b, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-brand/15 text-brand">
                  <Check className="size-3.5" strokeWidth={3} />
                </span>
                <span className="font-medium">{tr(b.text)}</span>
              </li>
            ))}
          </ul>
        )}
        {tr(p.buttonLabel) && <Btn to={p.buttonLink} label={tr(p.buttonLabel)} variant="dark" icon={ArrowRight} className="mt-10" />}
      </div>
    </div>
  );
}
const imageText = {
  type: 'imageText',
  label: L('صورة ونص', 'Image & text'),
  description: L('صورة بجانب محتوى ونقاط مميزات', 'Image next to content, bullets and a button'),
  icon: Columns2,
  category: 'content',
  fields: [
    f.image('image', L('الصورة', 'Image')),
    f.select('imagePosition', L('مكان الصورة', 'Image position'), [opt('start', 'في البداية', 'Start'), opt('end', 'في النهاية', 'End')]),
    f.text('eyebrow', L('عنوان صغير علوي', 'Eyebrow')),
    f.text('title', L('العنوان', 'Title')),
    f.rich('content', L('المحتوى', 'Content')),
    f.repeater('bullets', L('نقاط مميزة', 'Bullet points'), [f.text('text', L('النص', 'Text'))], { itemLabel: 'text', newItem: () => ({ text: L('ميزة جديدة', 'New point') }) }),
    f.text('buttonLabel', L('نص الزر', 'Button label')),
    f.link('buttonLink', L('رابط الزر', 'Button link')),
    f.plain('badgeValue', L('رقم الشارة (مثال 20+)', 'Badge value (e.g. 20+)')),
    f.text('badgeLabel', L('نص الشارة', 'Badge label')),
  ],
  defaults: () => ({
    image: '/uploads/stone-calacatta.svg',
    imagePosition: 'start',
    eyebrow: L('من نحن', 'About us'),
    title: L('عنوان القسم', 'Section title'),
    content: L('<p>اكتب نبذة عن الشركة أو المنتج هنا.</p>', '<p>Write about your company or product here.</p>'),
    bullets: [{ text: L('جودة عالية', 'Premium quality') }, { text: L('أسعار تنافسية', 'Competitive prices') }],
    buttonLabel: L('اعرف المزيد', 'Learn more'),
    buttonLink: '/about',
    badgeValue: '',
    badgeLabel: L('', ''),
  }),
  Component: ImageText,
};

/* ---------------------------------- CTA ---------------------------------- */
function Cta({ p }) {
  const { tr } = useI18n();
  const v = p.variant || 'brand';
  const cls = { brand: 'bg-brand text-white', dark: 'bg-ink text-white', light: 'bg-cream text-body', image: 'bg-ink text-white' }[v];
  return (
    <div className={`relative overflow-hidden ${cls}`}>
      {v === 'image' && p.image && (
        <>
          <img src={p.image} alt="" className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/70 to-black/40 rtl:bg-gradient-to-l" />
        </>
      )}
      <div className="relative mx-auto flex max-w-7xl flex-col items-start gap-8 px-5 py-20 md:flex-row md:items-center md:justify-between md:px-8 md:py-24">
        <div className="max-w-2xl">
          <h2 className="font-heading text-3xl leading-tight md:text-5xl">{tr(p.title)}</h2>
          {tr(p.text) && <p className="mt-4 text-lg opacity-80">{tr(p.text)}</p>}
        </div>
        <div className="flex shrink-0 flex-wrap gap-4">
          <Btn to={p.primaryLink} label={tr(p.primaryLabel)} variant={v === 'brand' ? 'light' : 'primary'} icon={ArrowRight} />
          <Btn to={p.secondaryLink} label={tr(p.secondaryLabel)} variant="outline" />
        </div>
      </div>
    </div>
  );
}
const cta = {
  type: 'cta',
  label: L('دعوة لاتخاذ إجراء', 'Call to action'),
  description: L('شريط بعنوان وأزرار تواصل', 'Banner with headline and buttons'),
  icon: Megaphone,
  category: 'content',
  style: FULL,
  fields: [
    f.text('title', L('العنوان', 'Title')),
    f.textarea('text', L('النص', 'Text'), { rows: 2 }),
    f.text('primaryLabel', L('نص الزر الأساسي', 'Primary button')),
    f.link('primaryLink', L('رابط الزر الأساسي', 'Primary link')),
    f.text('secondaryLabel', L('نص الزر الثانوي', 'Secondary button')),
    f.link('secondaryLink', L('رابط الزر الثانوي', 'Secondary link')),
    f.select('variant', L('الشكل', 'Style'), [opt('brand', 'لون العلامة', 'Brand color'), opt('dark', 'داكن', 'Dark'), opt('light', 'فاتح', 'Light'), opt('image', 'صورة خلفية', 'Background image')]),
    f.image('image', L('صورة الخلفية', 'Background image'), { show: (p) => p.variant === 'image' }),
  ],
  defaults: () => ({ title: L('جاهز لبدء مشروعك؟', 'Ready to start your project?'), text: L('تواصل معنا الآن للحصول على استشارة مجانية.', 'Contact us today for a free consultation.'), primaryLabel: L('تواصل معنا', 'Contact us'), primaryLink: '/contact', secondaryLabel: L('', ''), secondaryLink: '', variant: 'brand', image: '' }),
  Component: Cta,
};

/* --------------------------------- Spacer -------------------------------- */
const SPACE = { sm: 'h-6', md: 'h-12', lg: 'h-20', xl: 'h-32' };
const spacer = {
  type: 'spacer',
  label: L('مسافة / فاصل', 'Spacer / divider'),
  description: L('مسافة فارغة أو خط فاصل', 'Empty space or a divider line'),
  icon: Space,
  category: 'layout',
  style: { paddingTop: 'none', paddingBottom: 'none', animation: 'none' },
  fields: [f.select('size', L('الحجم', 'Size'), [opt('sm', 'صغير', 'Small'), opt('md', 'متوسط', 'Medium'), opt('lg', 'كبير', 'Large'), opt('xl', 'كبير جدًا', 'X-Large')]), f.bool('line', L('إظهار خط', 'Show line'))],
  defaults: () => ({ size: 'md', line: false }),
  Component: ({ p }) => <div className={`flex items-center ${SPACE[p.size] || SPACE.md}`}>{p.line && <div className="h-px w-full bg-current/15" />}</div>,
};

/* ---------------------------------- HTML --------------------------------- */
const html = {
  type: 'html',
  label: L('كود HTML مخصص', 'Custom HTML'),
  description: L('للمطورين: أي كود HTML أو تضمين', 'For developers: any HTML or embed'),
  icon: Code,
  category: 'advanced',
  style: { paddingTop: 'md', paddingBottom: 'md' },
  fields: [f.code('code', L('الكود', 'Code'))],
  defaults: () => ({ code: '<div style="text-align:center">Custom HTML</div>' }),
  Component: ({ p }) => <div dangerouslySetInnerHTML={{ __html: p.code || '' }} />,
};

export default [hero, slider, heading, richText, imageText, cta, spacer, html];
