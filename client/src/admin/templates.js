import { WIDGETS } from '../widgets/index.js';
import { L } from '../widgets/fields.js';
import { uid } from '../lib/content.js';

/** Starter layouts offered when creating a new page. */
export const PAGE_TEMPLATES = [
  { key: 'blank', label: L('صفحة فارغة', 'Blank page'), description: L('ابدأ من الصفر', 'Start from scratch'), blocks: [] },
  { key: 'landing', label: L('صفحة هبوط', 'Landing page'), description: L('واجهة + مميزات + منتجات + آراء + دعوة', 'Hero, features, products, testimonials, CTA'), blocks: ['hero', 'features', 'collectionGrid', 'testimonials', 'cta'] },
  { key: 'about', label: L('من نحن', 'About page'), description: L('قصة الشركة وخطوات العمل والأرقام', 'Story, process and numbers'), blocks: ['hero', 'imageText', 'steps', 'stats', 'cta'] },
  { key: 'contact', label: L('تواصل', 'Contact page'), description: L('بيانات تواصل ونموذج وأسئلة', 'Contact details, form and FAQ'), blocks: ['hero', 'contactInfo', 'contactForm', 'faq'] },
  { key: 'gallery', label: L('معرض أعمال', 'Portfolio'), description: L('عنوان ومعرض صور وفيديو', 'Heading, gallery and video'), blocks: ['hero', 'gallery', 'video', 'cta'] },
];

export function buildTemplate(key) {
  const tpl = PAGE_TEMPLATES.find((t) => t.key === key) || PAGE_TEMPLATES[0];
  return tpl.blocks.map((type) => {
    const def = WIDGETS[type];
    const props = def.defaults ? def.defaults() : {};
    if (type === 'hero') props.height = 'sm';
    return { id: uid(), type, props, style: {} };
  });
}
