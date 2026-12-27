import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { db, J, now, tx } from './index.js';
import { saveSettings } from './settings.js';
import { UPLOAD_DIR, config } from '../config.js';
import { hashPassword } from '../lib/password.js';
import { stoneSVG, STONES } from '../lib/marble.js';
import { registerMedia } from '../routes/media.js';
import { uid } from '../lib/util.js';

/* Demo content for a marble & natural stone company (Arabic + English). */

const L = (ar, en) => ({ ar, en });
const block = (type, props, style = {}) => ({ id: uid('b_'), type, props, style });
const img = (name) => `/uploads/stone-${name}.svg`;

function writeTextures() {
  for (const name of Object.keys(STONES)) {
    const filename = `stone-${name}.svg`;
    const svg = stoneSVG(name);
    fs.writeFileSync(path.join(UPLOAD_DIR, filename), svg);
    registerMedia({ filename, originalName: `${name}.svg`, mime: 'image/svg+xml', size: Buffer.byteLength(svg), alt: L(`رخام ${name}`, `${name} stone`) });
  }
}

const SETTINGS = {
  siteName: L('أونكس وورلد', 'Onyx World'),
  tagline: L('فن الحجر الطبيعي', 'The Art of Natural Stone'),
  defaultLang: 'ar',
  contact: {
    phone: '+20 100 000 0000',
    phone2: '+20 2 0000 0000',
    whatsapp: '+201000000000',
    email: 'info@example.com',
    address: L('المنطقة الصناعية، شق الثعبان، القاهرة، مصر', 'Shaq El Thoban Industrial Zone, Cairo, Egypt'),
    hours: L('السبت – الخميس: 9 صباحًا – 6 مساءً', 'Sat – Thu: 9 AM – 6 PM'),
    mapEmbed: 'https://www.google.com/maps?q=Shaq%20El%20Thoban%20Cairo&output=embed',
  },
  social: { facebook: 'https://facebook.com', instagram: 'https://instagram.com', x: '', youtube: 'https://youtube.com', linkedin: 'https://linkedin.com', tiktok: '' },
  footer: {
    about: L(
      'أونكس وورلد شركة متخصصة في استيراد وتصنيع وتوريد وتركيب أجود أنواع الرخام والجرانيت والأونكس للمشروعات السكنية والتجارية والفندقية.',
      'Onyx World imports, fabricates, supplies and installs premium marble, granite and onyx for residential, commercial and hospitality projects.',
    ),
    copyright: L('© {year} أونكس وورلد. جميع الحقوق محفوظة.', '© {year} Onyx World. All rights reserved.'),
    showContact: true,
  },
  seo: {
    titleSuffix: L('أونكس وورلد', 'Onyx World'),
    description: L('رخام وجرانيت وأونكس طبيعي فاخر – توريد وتصنيع وتركيب بأعلى جودة.', 'Premium natural marble, granite and onyx — supply, fabrication and installation.'),
    ogImage: img('calacatta'),
    gaId: '',
  },
};

const PRODUCT_FIELDS = [
  { key: 'category', type: 'select', label: L('النوع', 'Category'), options: [{ value: 'marble', label: L('رخام', 'Marble') }, { value: 'granite', label: L('جرانيت', 'Granite') }, { value: 'onyx', label: L('أونكس', 'Onyx') }], showInSpecs: true },
  { key: 'origin', type: 'text', localized: true, label: L('بلد المنشأ', 'Origin'), showInSpecs: true },
  { key: 'color', type: 'text', localized: true, label: L('اللون', 'Color'), showInSpecs: true },
  { key: 'finish', type: 'text', localized: true, label: L('التشطيب', 'Finish'), showInSpecs: true },
  { key: 'thickness', type: 'text', localized: false, label: L('السُمك', 'Thickness'), showInSpecs: true },
  { key: 'applications', type: 'text', localized: true, label: L('الاستخدامات', 'Applications'), showInSpecs: true },
  { key: 'featured', type: 'boolean', label: L('منتج مميز', 'Featured'), showInSpecs: false },
  { key: 'summary', type: 'textarea', localized: true, label: L('وصف مختصر', 'Summary'), showInSpecs: false },
  { key: 'description', type: 'richtext', localized: true, label: L('الوصف التفصيلي', 'Description'), showInSpecs: false },
  { key: 'gallery', type: 'gallery', label: L('معرض الصور', 'Gallery'), showInSpecs: false },
];

const PROJECT_FIELDS = [
  { key: 'location', type: 'text', localized: true, label: L('الموقع', 'Location'), showInSpecs: true },
  { key: 'client', type: 'text', localized: true, label: L('العميل', 'Client'), showInSpecs: true },
  { key: 'year', type: 'number', label: L('سنة التنفيذ', 'Year'), showInSpecs: true },
  { key: 'area', type: 'text', localized: false, label: L('المساحة', 'Area'), showInSpecs: true },
  { key: 'stones', type: 'text', localized: true, label: L('الخامات المستخدمة', 'Stones used'), showInSpecs: true },
  { key: 'featured', type: 'boolean', label: L('مشروع مميز', 'Featured'), showInSpecs: false },
  { key: 'summary', type: 'textarea', localized: true, label: L('وصف مختصر', 'Summary'), showInSpecs: false },
  { key: 'description', type: 'richtext', localized: true, label: L('تفاصيل المشروع', 'Project details'), showInSpecs: false },
  { key: 'gallery', type: 'gallery', label: L('معرض الصور', 'Gallery'), showInSpecs: false },
];

const desc = (ar, en) =>
  L(
    `<p>${ar}</p><h3>المميزات</h3><ul><li>بلوكات منتقاة يدويًا من المحجر</li><li>تقطيع وتشطيب بماكينات CNC حديثة</li><li>متاح بمقاسات حسب الطلب</li></ul>`,
    `<p>${en}</p><h3>Highlights</h3><ul><li>Hand-selected blocks from the quarry</li><li>Cut and finished on modern CNC machinery</li><li>Available in custom sizes</li></ul>`,
  );

const PRODUCTS = [
  ['carrara', L('كرارا أبيض', 'Carrara White'), 'marble', L('إيطاليا', 'Italy'), L('أبيض بعروق رمادية', 'White with grey veins'), true, L('الرخام الإيطالي الكلاسيكي بخلفية بيضاء ناعمة وعروق رمادية رقيقة.', 'The classic Italian marble: a soft white background with delicate grey veining.')],
  ['calacatta', L('كالاكاتا جولد', 'Calacatta Gold'), 'marble', L('إيطاليا', 'Italy'), L('أبيض بعروق ذهبية', 'White with gold veins'), true, L('من أندر وأفخم أنواع الرخام، بعروق ذهبية جريئة على خلفية بيضاء ناصعة.', 'One of the rarest luxury marbles, with bold golden veins on a bright white base.')],
  ['nero', L('نيرو ماركينا', 'Nero Marquina'), 'marble', L('إسبانيا', 'Spain'), L('أسود بعروق بيضاء', 'Black with white veins'), true, L('رخام أسود عميق تتخلله عروق بيضاء حادة، مثالي للتصميمات العصرية.', 'Deep black marble crossed by crisp white veins — ideal for contemporary interiors.')],
  ['emperador', L('إمبرادور داكن', 'Emperador Dark'), 'marble', L('إسبانيا', 'Spain'), L('بني داكن', 'Dark brown'), false, L('دفء البني الداكن مع شبكة عروق فاتحة تمنح المكان فخامة كلاسيكية.', 'Warm dark brown with a web of light veins for a classic, rich look.')],
  ['verde', L('فيردي جواتيمالا', 'Verde Guatemala'), 'marble', L('الهند', 'India'), L('أخضر داكن', 'Deep green'), false, L('رخام أخضر مميز بعروق فاتحة، يضيف لمسة طبيعية فريدة.', 'A distinctive green marble with pale veins that brings a unique natural touch.')],
  ['crema', L('كريما مارفيل', 'Crema Marfil'), 'marble', L('إسبانيا', 'Spain'), L('بيج كريمي', 'Creamy beige'), false, L('رخام بيج كريمي هادئ ومتجانس، من أكثر الأنواع طلبًا للأرضيات.', 'A calm, uniform creamy beige — one of the most requested marbles for floors.')],
  ['galala', L('جلالة مصري', 'Galala Beige'), 'marble', L('مصر', 'Egypt'), L('بيج فاتح', 'Light beige'), true, L('فخر الرخام المصري من جبل الجلالة، بلون بيج فاتح وجودة تصديرية.', 'The pride of Egyptian marble from the Galala mountains — light beige, export quality.')],
  ['sunny', L('صني منيا', 'Sunny Menia'), 'marble', L('مصر', 'Egypt'), L('بيج ذهبي', 'Golden beige'), false, L('رخام مصري بدرجات البيج الذهبي الدافئة، اقتصادي ومناسب للمشروعات الكبيرة.', 'Egyptian marble in warm golden beige tones — great value for large projects.')],
  ['onyx', L('أونكس عسلي', 'Honey Onyx'), 'onyx', L('إيران', 'Iran'), L('عسلي شفاف', 'Translucent honey'), true, L('حجر شبه شفاف بدرجات العسل والكهرمان، يتألق مع الإضاءة الخلفية.', 'A semi-translucent stone in honey and amber hues that glows when backlit.')],
  ['aswan', L('أحمر أسوان', 'Red Aswan'), 'granite', L('مصر', 'Egypt'), L('أحمر محبب', 'Speckled red'), false, L('جرانيت مصري شديد الصلابة باللون الأحمر المحبب، مثالي للواجهات والأرضيات الخارجية.', 'Extremely hard Egyptian granite in speckled red — perfect for facades and outdoor floors.')],
  ['halayeb', L('رمادي حلايب', 'Halayeb Grey'), 'granite', L('مصر', 'Egypt'), L('رمادي', 'Grey'), false, L('جرانيت رمادي متوازن، مقاوم للعوامل الجوية والاحتكاك.', 'Balanced grey granite, resistant to weather and heavy traffic.')],
  ['travertine', L('ترافرتين كلاسيك', 'Classic Travertine'), 'marble', L('تركيا', 'Turkey'), L('بيج بطبقات', 'Layered beige'), false, L('حجر ترافرتين بطبقات طبيعية مميزة، يضفي طابعًا دافئًا على الواجهات.', 'Travertine with characterful natural layers — warm and elegant on facades.')],
];

const PROJECTS = [
  ['villa-new-cairo', L('فيلا خاصة – التجمع الخامس', 'Private Villa – New Cairo'), L('القاهرة الجديدة', 'New Cairo'), 2025, '1,200 m²', 'calacatta', L('كالاكاتا جولد، نيرو ماركينا', 'Calacatta Gold, Nero Marquina')],
  ['riviera-hotel', L('فندق ريفييرا – الغردقة', 'Riviera Resort – Hurghada'), L('الغردقة', 'Hurghada'), 2024, '8,500 m²', 'galala', L('جلالة مصري، أونكس عسلي', 'Galala Beige, Honey Onyx')],
  ['capital-hq', L('مقر إداري – العاصمة الإدارية', 'Corporate HQ – New Capital'), L('العاصمة الإدارية الجديدة', 'New Administrative Capital'), 2024, '5,000 m²', 'halayeb', L('رمادي حلايب، كرارا أبيض', 'Halayeb Grey, Carrara White')],
  ['zayed-compound', L('كمبوند سكني – الشيخ زايد', 'Residential Compound – Sheikh Zayed'), L('الشيخ زايد', 'Sheikh Zayed'), 2023, '22,000 m²', 'sunny', L('صني منيا، أحمر أسوان', 'Sunny Menia, Red Aswan')],
  ['onyx-lounge', L('صالة كبار الزوار – أونكس مضاء', 'VIP Lounge – Backlit Onyx'), L('القاهرة', 'Cairo'), 2025, '450 m²', 'onyx', L('أونكس عسلي', 'Honey Onyx')],
  ['marina-penthouse', L('بنتهاوس – الساحل الشمالي', 'Penthouse – North Coast'), L('الساحل الشمالي', 'North Coast'), 2023, '650 m²', 'carrara', L('كرارا أبيض، فيردي جواتيمالا', 'Carrara White, Verde Guatemala')],
];

const CTA_GLOBAL = () => [
  block(
    'cta',
    {
      title: L('هل لديك مشروع؟ دعنا نختار لك الحجر المثالي', 'Have a project? Let us find the perfect stone'),
      text: L('فريقنا جاهز لزيارة موقعك وتقديم عينات وعرض سعر خلال 48 ساعة.', 'Our team can visit your site, bring samples and send a quotation within 48 hours.'),
      primaryLabel: L('اطلب عرض سعر', 'Request a quote'),
      primaryLink: '/contact',
      secondaryLabel: L('تصفح المنتجات', 'Browse products'),
      secondaryLink: '/products',
      image: img('nero'),
      variant: 'image',
    },
    { paddingTop: 'none', paddingBottom: 'none', container: 'full' },
  ),
];

const pageHero = (title, subtitle, stone) =>
  block('hero', { eyebrow: L('أونكس وورلد', 'Onyx World'), title, subtitle, image: img(stone), overlay: 55, height: 'sm', align: 'center', buttons: [] });

function homeBlocks(ctaId) {
  return [
    block('slider', {
      slides: [
        {
          image: img('nero'),
          eyebrow: L('منذ 2004', 'Since 2004'),
          title: L('فخامة الحجر الطبيعي لمساحات استثنائية', 'Timeless natural stone for exceptional spaces'),
          subtitle: L('رخام وجرانيت وأونكس مستورد ومصري — توريد وتصنيع وتركيب بأعلى معايير الجودة.', 'Imported and Egyptian marble, granite and onyx — supplied, fabricated and installed to the highest standards.'),
          buttonLabel: L('تصفح المنتجات', 'Explore products'),
          buttonLink: '/products',
          button2Label: L('تواصل معنا', 'Contact us'),
          button2Link: '/contact',
        },
        {
          image: img('calacatta'),
          eyebrow: L('مجموعة 2026', 'The 2026 collection'),
          title: L('كالاكاتا جولد: أيقونة الرخام الإيطالي', 'Calacatta Gold: an icon of Italian marble'),
          subtitle: L('بلوكات منتقاة بعناية من أشهر محاجر كرارا.', 'Carefully selected blocks from the finest quarries of Carrara.'),
          buttonLabel: L('اكتشف المزيد', 'Discover more'),
          buttonLink: '/products/calacatta',
          button2Label: L('', ''),
          button2Link: '',
        },
        {
          image: img('onyx'),
          eyebrow: L('أونكس مضاء', 'Backlit onyx'),
          title: L('ضوء يتسلل عبر الحجر', 'Light that flows through stone'),
          subtitle: L('حلول أونكس مضاء للجدران والكاونترات وصالات الاستقبال.', 'Backlit onyx solutions for feature walls, counters and lobbies.'),
          buttonLabel: L('شاهد مشاريعنا', 'See our projects'),
          buttonLink: '/projects',
          button2Label: L('', ''),
          button2Link: '',
        },
      ],
      autoplay: true,
      interval: 6,
      height: 'full',
      overlay: 50,
      align: 'start',
    }),
    block('features', {
      eyebrow: L('لماذا نحن', 'Why Onyx World'),
      title: L('خبرة تصنع الفرق في كل لوح', 'Expertise you can see in every slab'),
      subtitle: L('من المحجر إلى موقعك، نتحكم في كل مرحلة لضمان جودة لا تقبل المساومة.', 'From quarry to site, we control every step to guarantee uncompromising quality.'),
      columns: '4',
      variant: 'cards',
      items: [
        { icon: 'gem', title: L('خامات منتقاة', 'Hand-picked stone'), text: L('نختار البلوكات بأنفسنا من أفضل المحاجر حول العالم.', 'We select every block ourselves from the world’s best quarries.') },
        { icon: 'ruler', title: L('تقطيع بدقة CNC', 'CNC precision'), text: L('ماكينات حديثة لتقطيع وتشكيل الرخام بدقة متناهية.', 'Modern machinery to cut and shape stone with millimetre precision.') },
        { icon: 'truck', title: L('توريد وتركيب', 'Supply & install'), text: L('فرق تركيب محترفة وتسليم في المواعيد المحددة.', 'Professional installation crews and on-time delivery.') },
        { icon: 'shield', title: L('ضمان الجودة', 'Quality guarantee'), text: L('ضمان مكتوب على الخامة والتركيب وخدمة ما بعد البيع.', 'Written warranty on material and installation, plus after-sales care.') },
      ],
    }),
    block(
      'collectionGrid',
      {
        eyebrow: L('مجموعتنا', 'Our collection'),
        title: L('أنواع مميزة من الرخام والجرانيت', 'Signature marble & granite'),
        subtitle: L('اكتشف مجموعة مختارة من أكثر الخامات طلبًا لدى عملائنا.', 'Discover a curated selection of our clients’ favourite stones.'),
        collection: 'products',
        limit: 6,
        columns: '3',
        onlyFeatured: true,
        showFilter: false,
        cardStyle: 'overlay',
        sort: 'manual',
        buttonLabel: L('عرض كل المنتجات', 'View all products'),
        buttonLink: '/products',
      },
      { bg: 'cream' },
    ),
    block('imageText', {
      image: img('calacatta'),
      imagePosition: 'start',
      eyebrow: L('من نحن', 'About us'),
      title: L('أكثر من 20 عامًا في عالم الحجر الطبيعي', 'Over 20 years in natural stone'),
      content: L(
        '<p>بدأت أونكس وورلد كورشة صغيرة في شق الثعبان، واليوم أصبحت من الأسماء الرائدة في توريد وتصنيع الرخام في مصر والشرق الأوسط.</p><p>نجمع بين الحرفية التقليدية وأحدث تقنيات التصنيع لنقدم لعملائنا قطعًا تدوم لأجيال.</p>',
        '<p>Onyx World started as a small workshop in Shaq El Thoban; today it is one of the leading names in marble supply and fabrication in Egypt and the Middle East.</p><p>We combine traditional craftsmanship with the latest fabrication technology to deliver pieces that last for generations.</p>',
      ),
      bullets: [{ text: L('مصنع على مساحة 10,000 م²', '10,000 m² fabrication plant') }, { text: L('مخزون دائم لأكثر من 60 نوعًا', 'Permanent stock of 60+ stone types') }, { text: L('تصدير إلى 12 دولة', 'Exporting to 12 countries') }],
      buttonLabel: L('اعرف المزيد', 'Learn more'),
      buttonLink: '/about',
      badgeValue: '20+',
      badgeLabel: L('عامًا من الخبرة', 'years of experience'),
    }),
    block(
      'stats',
      {
        eyebrow: L('', ''),
        title: L('', ''),
        variant: 'divided',
        items: [
          { value: 20, prefix: '', suffix: '+', label: L('عامًا من الخبرة', 'Years of experience') },
          { value: 1500, prefix: '', suffix: '+', label: L('مشروع منفذ', 'Projects delivered') },
          { value: 60, prefix: '', suffix: '+', label: L('نوع من الحجر', 'Stone varieties') },
          { value: 12, prefix: '', suffix: '', label: L('دولة نصدّر إليها', 'Export countries') },
        ],
      },
      { bg: 'dark', bgImage: img('nero'), overlay: 75, paddingTop: 'md', paddingBottom: 'md' },
    ),
    block('collectionGrid', {
      eyebrow: L('أعمالنا', 'Our work'),
      title: L('مشاريع نفخر بها', 'Projects we are proud of'),
      subtitle: L('', ''),
      collection: 'projects',
      limit: 3,
      columns: '3',
      onlyFeatured: false,
      showFilter: false,
      cardStyle: 'classic',
      sort: 'manual',
      buttonLabel: L('كل المشاريع', 'All projects'),
      buttonLink: '/projects',
    }),
    block(
      'testimonials',
      {
        eyebrow: L('آراء العملاء', 'Testimonials'),
        title: L('ثقة عملائنا هي رصيدنا الحقيقي', 'Our clients’ trust is our true asset'),
        subtitle: L('', ''),
        columns: '3',
        items: [
          { quote: L('جودة الخامة ودقة التركيب فاقت توقعاتنا، والتسليم كان في الموعد تمامًا.', 'The stone quality and installation precision exceeded our expectations — and delivery was right on time.'), name: L('م. أحمد سامي', 'Eng. Ahmed Samy'), role: L('مدير مشروعات', 'Projects director'), avatar: '', rating: 5 },
          { quote: L('اخترنا الأونكس المضاء لصالة الاستقبال وكانت النتيجة مبهرة لكل الضيوف.', 'We chose backlit onyx for our lobby and every guest is amazed by the result.'), name: L('سارة منصور', 'Sara Mansour'), role: L('مصممة داخلية', 'Interior designer'), avatar: '', rating: 5 },
          { quote: L('فريق محترف يقدم استشارة حقيقية ويساعدك على اختيار الأنسب لميزانيتك.', 'A professional team that gives real advice and helps you choose the best stone for your budget.'), name: L('خالد الرفاعي', 'Khaled El-Refaey'), role: L('مالك فيلا', 'Villa owner'), avatar: '', rating: 5 },
        ],
      },
      { bg: 'cream' },
    ),
    block('global', { globalId: ctaId }),
  ];
}

function aboutBlocks(ctaId) {
  return [
    pageHero(L('من نحن', 'About us'), L('قصة شغف بالحجر الطبيعي بدأت منذ أكثر من عشرين عامًا.', 'A passion for natural stone that began more than twenty years ago.'), 'carrara'),
    block('imageText', {
      image: img('emperador'),
      imagePosition: 'end',
      eyebrow: L('قصتنا', 'Our story'),
      title: L('من ورشة صغيرة إلى علامة رائدة', 'From a small workshop to a leading brand'),
      content: L(
        '<p>تأسست أونكس وورلد عام 2004 على يد مجموعة من الحرفيين المتخصصين في الرخام. ومع الوقت توسعنا لنمتلك مصنعًا متكاملًا ومعارض في القاهرة والإسكندرية.</p><p>رسالتنا أن نجعل جمال الحجر الطبيعي في متناول كل مشروع، مع الحفاظ على أعلى معايير الجودة والاستدامة.</p>',
        '<p>Onyx World was founded in 2004 by a group of craftsmen specialised in marble. Over time we grew into a fully integrated factory with showrooms in Cairo and Alexandria.</p><p>Our mission is to bring the beauty of natural stone to every project while keeping the highest standards of quality and sustainability.</p>',
      ),
      bullets: [],
      buttonLabel: L('', ''),
      buttonLink: '',
      badgeValue: '2004',
      badgeLabel: L('سنة التأسيس', 'Founded'),
    }),
    block(
      'steps',
      {
        eyebrow: L('كيف نعمل', 'How we work'),
        title: L('من المحجر إلى موقعك في 4 خطوات', 'From quarry to your site in 4 steps'),
        subtitle: L('', ''),
        items: [
          { icon: 'mountain', title: L('الاختيار', 'Selection'), text: L('نختار البلوكات من المحاجر ونفحصها بعناية.', 'We select and inspect every block at the quarry.') },
          { icon: 'factory', title: L('التصنيع', 'Fabrication'), text: L('تقطيع وتشكيل باستخدام أحدث الماكينات.', 'Cutting and shaping on state-of-the-art machines.') },
          { icon: 'sparkles', title: L('التشطيب', 'Finishing'), text: L('تلميع أو تطفية أو تعتيق حسب رغبتك.', 'Polished, honed or antiqued — your choice.') },
          { icon: 'hammer', title: L('التركيب', 'Installation'), text: L('فرق متخصصة تركّب وتسلّم المشروع نظيفًا.', 'Specialist crews install and hand over a clean site.') },
        ],
      },
      { bg: 'cream' },
    ),
    block('features', {
      eyebrow: L('قيمنا', 'Our values'),
      title: L('ما نؤمن به', 'What we believe in'),
      subtitle: L('', ''),
      columns: '3',
      variant: 'minimal',
      items: [
        { icon: 'award', title: L('الجودة أولًا', 'Quality first'), text: L('لا نتنازل عن الجودة مهما كان حجم المشروع.', 'We never compromise on quality, whatever the project size.') },
        { icon: 'handshake', title: L('الشفافية', 'Transparency'), text: L('أسعار واضحة ومواعيد ملتزمة بها.', 'Clear pricing and committed timelines.') },
        { icon: 'leaf', title: L('الاستدامة', 'Sustainability'), text: L('إعادة تدوير المياه والمخلفات في مصنعنا.', 'Water and waste recycling in our factory.') },
      ],
    }),
    block(
      'stats',
      {
        eyebrow: L('', ''),
        title: L('', ''),
        variant: 'plain',
        items: [
          { value: 250, prefix: '', suffix: '+', label: L('موظف وحرفي', 'Staff & craftsmen') },
          { value: 10000, prefix: '', suffix: ' m²', label: L('مساحة المصنع', 'Factory area') },
          { value: 3, prefix: '', suffix: '', label: L('معارض', 'Showrooms') },
        ],
      },
      { bg: 'dark', paddingTop: 'md', paddingBottom: 'md' },
    ),
    block('global', { globalId: ctaId }),
  ];
}

function seedAll() {
  writeTextures();
  saveSettings(SETTINGS);
  const t = now();

  const adminId = db
    .prepare('INSERT INTO users (name, email, password, role, created_at) VALUES (?,?,?,?,?)')
    .run('Administrator', config.admin.email, hashPassword(config.admin.password), 'admin', t).lastInsertRowid;
  if (config.editor && config.editor.email !== config.admin.email) {
    db.prepare('INSERT INTO users (name, email, password, role, created_at) VALUES (?,?,?,?,?)')
      .run('Editor', config.editor.email, hashPassword(config.editor.password), 'editor', t);
  }

  // Collections
  const addCollection = (slug, name, fields, options, sort) =>
    db.prepare('INSERT INTO collections (slug, name, fields, options, sort, created_at, updated_at) VALUES (?,?,?,?,?,?,?)').run(slug, J(name), J(fields), J(options), sort, t, t).lastInsertRowid;
  const productsId = addCollection('products', L('المنتجات', 'Products'), PRODUCT_FIELDS, { detailPage: true, subtitleField: 'origin', filterField: 'category', listPage: '/products', icon: 'gem' }, 1);
  const projectsId = addCollection('projects', L('المشاريع', 'Projects'), PROJECT_FIELDS, { detailPage: true, subtitleField: 'location', filterField: '', listPage: '/projects', icon: 'building' }, 2);

  const addEntry = db.prepare('INSERT INTO entries (collection_id, slug, title, cover, data, status, sort, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)');
  PRODUCTS.forEach(([slug, title, category, origin, color, featured, summary], i) => {
    const others = Object.keys(STONES).filter((s) => s !== slug).slice(i % 4, (i % 4) + 2);
    addEntry.run(
      productsId,
      slug,
      J(title),
      img(slug),
      J({
        category,
        origin,
        color,
        finish: L('لامع / مطفي / معتّق', 'Polished / Honed / Antique'),
        thickness: '2 cm – 3 cm',
        applications: L('أرضيات، حوائط، مطابخ، سلالم', 'Floors, walls, kitchens, stairs'),
        featured,
        summary,
        description: desc(summary.ar, summary.en),
        gallery: [img(slug), ...others.map(img)],
      }),
      'published',
      i + 1,
      t,
      t,
    );
  });
  PROJECTS.forEach(([slug, title, location, year, area, stone, stones], i) => {
    addEntry.run(
      projectsId,
      slug,
      J(title),
      img(stone),
      J({
        location,
        client: L('عميل خاص', 'Private client'),
        year,
        area,
        stones,
        featured: i < 3,
        summary: L(`توريد وتركيب ${stones.ar} بمساحة ${area}.`, `Supply and installation of ${stones.en} across ${area}.`),
        description: L(
          `<p>نفذ فريق أونكس وورلد أعمال الرخام بالكامل لهذا المشروع، بدءًا من اختيار البلوكات وحتى التركيب والتلميع النهائي.</p><p>الخامات المستخدمة: ${stones.ar}.</p>`,
          `<p>The Onyx World team delivered all stone works for this project, from block selection to installation and final polishing.</p><p>Stones used: ${stones.en}.</p>`,
        ),
        gallery: [img(stone), img('carrara'), img('nero')],
      }),
      'published',
      i + 1,
      t,
      t,
    );
  });

  // Reusable widget
  const ctaId = db.prepare('INSERT INTO globals (name, blocks, created_at, updated_at) VALUES (?,?,?,?)').run('CTA – طلب عرض سعر / Request a quote', J(CTA_GLOBAL()), t, t).lastInsertRowid;
  const ctaRef = String(ctaId);

  // Pages
  const addPage = (slug, title, blocks, { home = false, seo = {}, options = {} } = {}) =>
    db
      .prepare('INSERT INTO pages (slug, title, seo, blocks, options, status, is_home, created_at, updated_at, updated_by) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .run(slug, J(title), J(seo), J(blocks), J(options), 'published', home ? 1 : 0, t, t, adminId);

  addPage('home', L('الرئيسية', 'Home'), homeBlocks(ctaRef), { home: true });
  addPage('about', L('من نحن', 'About us'), aboutBlocks(ctaRef), {
    seo: { title: L('من نحن', 'About us'), description: L('تعرف على قصة أونكس وورلد وخبرتنا في الحجر الطبيعي.', 'Discover the story of Onyx World and our natural stone expertise.') },
  });
  addPage('products', L('المنتجات', 'Products'), [
    pageHero(L('منتجاتنا', 'Our products'), L('رخام وجرانيت وأونكس من أفضل المحاجر في العالم.', 'Marble, granite and onyx from the world’s finest quarries.'), 'calacatta'),
    block('collectionGrid', {
      eyebrow: L('', ''),
      title: L('', ''),
      subtitle: L('', ''),
      collection: 'products',
      limit: 60,
      columns: '3',
      onlyFeatured: false,
      showFilter: true,
      cardStyle: 'overlay',
      sort: 'manual',
      buttonLabel: L('', ''),
      buttonLink: '',
    }),
    block('global', { globalId: ctaRef }),
  ]);
  addPage('projects', L('المشاريع', 'Projects'), [
    pageHero(L('مشاريعنا', 'Our projects'), L('نماذج من أعمالنا في المشروعات السكنية والتجارية والفندقية.', 'A selection of our residential, commercial and hospitality work.'), 'emperador'),
    block('collectionGrid', { eyebrow: L('', ''), title: L('', ''), subtitle: L('', ''), collection: 'projects', limit: 60, columns: '3', onlyFeatured: false, showFilter: false, cardStyle: 'classic', sort: 'manual', buttonLabel: L('', ''), buttonLink: '' }),
    block(
      'logos',
      {
        title: L('شركاء النجاح', 'Trusted by'),
        grayscale: true,
        columns: '6',
        items: ['Riviera', 'Capital Group', 'Nile Homes', 'Zayed Dev', 'Marina', 'Atlas'].map((name) => ({ image: '', name: L(name, name), link: '' })),
      },
      { bg: 'cream', paddingTop: 'md', paddingBottom: 'md' },
    ),
    block('global', { globalId: ctaRef }),
  ]);
  addPage('contact', L('تواصل معنا', 'Contact us'), [
    pageHero(L('تواصل معنا', 'Contact us'), L('يسعدنا الرد على استفساراتك وتقديم عرض سعر مجاني.', 'We are happy to answer your questions and send a free quotation.'), 'nero'),
    block('contactInfo', { eyebrow: L('بيانات التواصل', 'Get in touch'), title: L('زورونا في المعرض', 'Visit our showroom'), subtitle: L('', ''), showMap: true, mapEmbed: '', mapHeight: 420 }),
    block(
      'contactForm',
      {
        eyebrow: L('راسلنا', 'Write to us'),
        title: L('اطلب عرض سعر', 'Request a quotation'),
        subtitle: L('املأ النموذج وسيتواصل معك أحد مستشارينا خلال يوم عمل.', 'Fill in the form and one of our consultants will contact you within one business day.'),
        formName: 'quote',
        submitLabel: L('إرسال الطلب', 'Send request'),
        successMessage: L('شكرًا لتواصلك! سنعاود الاتصال بك قريبًا.', 'Thank you! We will get back to you shortly.'),
        variant: 'card',
        fields: [
          { name: 'name', label: L('الاسم بالكامل', 'Full name'), type: 'text', required: true, width: 'half', options: L('', '') },
          { name: 'phone', label: L('رقم الهاتف', 'Phone'), type: 'tel', required: true, width: 'half', options: L('', '') },
          { name: 'email', label: L('البريد الإلكتروني', 'Email'), type: 'email', required: false, width: 'half', options: L('', '') },
          { name: 'stone', label: L('نوع الخامة', 'Stone type'), type: 'select', required: false, width: 'half', options: L('رخام\nجرانيت\nأونكس\nغير متأكد', 'Marble\nGranite\nOnyx\nNot sure') },
          { name: 'message', label: L('تفاصيل المشروع', 'Project details'), type: 'textarea', required: true, width: 'full', options: L('', '') },
        ],
      },
      { bg: 'cream', container: 'narrow' },
    ),
    block('faq', {
      eyebrow: L('أسئلة شائعة', 'FAQ'),
      title: L('إجابات لأكثر الأسئلة تكرارًا', 'Answers to common questions'),
      subtitle: L('', ''),
      layout: 'split',
      items: [
        { q: L('هل توفرون عينات قبل الشراء؟', 'Do you provide samples before purchase?'), a: L('نعم، يمكننا إرسال عينات أو زيارة المعرض لمعاينة الألواح كاملة.', 'Yes — we can send samples, or you can visit our showroom to see full slabs.') },
        { q: L('ما هي مدة التوريد؟', 'What is the lead time?'), a: L('الخامات المتوفرة بالمخزون تورد خلال 3–7 أيام، والطلبات الخاصة حسب الكمية.', 'In-stock stones ship within 3–7 days; special orders depend on quantity.') },
        { q: L('هل تقومون بالتركيب خارج القاهرة؟', 'Do you install outside Cairo?'), a: L('نعم، نعمل في جميع محافظات مصر وبعض دول الخليج.', 'Yes, we work across Egypt and in several Gulf countries.') },
        { q: L('هل يوجد ضمان؟', 'Is there a warranty?'), a: L('نقدم ضمانًا مكتوبًا على الخامة وأعمال التركيب.', 'We provide a written warranty on both material and installation.') },
      ],
    }),
  ]);

  // Menus
  const item = (ar, en, link, children = []) => ({ id: uid('m_'), label: L(ar, en), link, newTab: false, children });
  const addMenu = db.prepare('INSERT INTO menus (key, name, items, updated_at) VALUES (?,?,?,?)');
  addMenu.run('header', 'Header / القائمة الرئيسية', J([
    item('الرئيسية', 'Home', '/'),
    item('من نحن', 'About', '/about'),
    item('المنتجات', 'Products', '/products', [
      item('كرارا أبيض', 'Carrara White', '/products/carrara'),
      item('كالاكاتا جولد', 'Calacatta Gold', '/products/calacatta'),
      item('نيرو ماركينا', 'Nero Marquina', '/products/nero'),
      item('أونكس عسلي', 'Honey Onyx', '/products/onyx'),
      item('كل المنتجات', 'All products', '/products'),
    ]),
    item('المشاريع', 'Projects', '/projects'),
    item('تواصل معنا', 'Contact', '/contact'),
  ]), t);
  addMenu.run('footer', 'Footer / الفوتر', J([
    item('الشركة', 'Company', '', [item('من نحن', 'About us', '/about'), item('المشاريع', 'Projects', '/projects'), item('تواصل معنا', 'Contact', '/contact')]),
    item('المنتجات', 'Products', '', [item('كرارا أبيض', 'Carrara White', '/products/carrara'), item('جلالة مصري', 'Galala Beige', '/products/galala'), item('أحمر أسوان', 'Red Aswan', '/products/aswan'), item('كل المنتجات', 'All products', '/products')]),
  ]), t);

  // A sample message so the inbox isn't empty
  db.prepare('INSERT INTO messages (form, data, page, ip, created_at) VALUES (?,?,?,?,?)').run(
    'quote',
    J({ name: 'محمد علي', phone: '+20 111 222 3333', email: 'client@example.com', stone: 'رخام', message: 'أرغب في عرض سعر لرخام كرارا لأرضيات فيلا بمساحة 300 متر.' }),
    '/ar/contact',
    '127.0.0.1',
    t,
  );
}

const TABLES = ['messages', 'media', 'menus', 'entries', 'collections', 'globals', 'revisions', 'pages', 'settings', 'users'];

export function seed({ force = false } = {}) {
  const hasUsers = db.prepare('SELECT COUNT(*) AS n FROM users').get().n > 0;
  if (hasUsers && !force) return false;
  // A public server must not get an admin account whose password is printed in the README.
  if (config.isProd && config.admin.isDefault) {
    throw new Error('ADMIN_PASSWORD must be set in production before the admin account is created (see README → Render).');
  }
  tx(() => {
    for (const tbl of TABLES) db.exec(`DELETE FROM ${tbl}`);
    db.exec("DELETE FROM sqlite_sequence");
    seedAll();
  });
  return true;
}

// Never print a password that came from the environment (it would end up in hosting logs).
const loginHint = () =>
  config.admin.isDefault
    ? `${config.admin.email} / ${config.admin.password}  (default — change it after first login)`
    : `${config.admin.email} (password from ADMIN_PASSWORD)`;

export function seedIfEmpty() {
  if (seed()) {
    console.log('\n  ✔ Database was empty — demo content created.');
    console.log(`    Admin login: ${loginHint()}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  seed({ force: process.argv.includes('--force') });
  console.log('✔ Demo content seeded.');
  console.log(`  Admin login: ${loginHint()}`);
}
