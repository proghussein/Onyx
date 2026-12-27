/**
 * Field definition helpers shared by widgets, collections and settings.
 * A field: { key, type, label: {ar,en}, localized?, options?, fields? (repeater), show?(values) }
 */
export const L = (ar, en) => ({ ar, en });
export const opt = (value, ar, en) => ({ value, label: L(ar, en) });

const mk =
  (type, localized = false) =>
  (key, label, o = {}) => ({ key, type, label, ...(localized ? { localized: true } : {}), ...o });

export const f = {
  text: mk('text', true),
  textarea: mk('textarea', true),
  rich: mk('richtext', true),
  plain: mk('text'),
  number: mk('number'),
  bool: mk('boolean'),
  color: mk('color'),
  image: mk('image'),
  gallery: mk('gallery'),
  link: mk('link'),
  icon: mk('icon'),
  code: mk('code'),
  collection: mk('collection'),
  global: mk('global'),
  select: (key, label, options, o = {}) => ({ key, type: 'select', label, options, ...o }),
  repeater: (key, label, fields, o = {}) => ({ key, type: 'repeater', label, fields, ...o }),
};

export const BTN_VARIANTS = [opt('primary', 'أساسي', 'Primary'), opt('outline', 'إطار', 'Outline'), opt('light', 'فاتح', 'Light'), opt('dark', 'داكن', 'Dark')];
export const ALIGN = [opt('start', 'بداية السطر', 'Start'), opt('center', 'وسط', 'Center')];
export const COLUMNS = (list = [2, 3, 4]) => list.map((c) => opt(String(c), `${c} أعمدة`, `${c} columns`));

export const headingFields = () => [
  f.text('eyebrow', L('عنوان صغير علوي', 'Eyebrow')),
  f.text('title', L('العنوان', 'Title')),
  f.textarea('subtitle', L('الوصف', 'Subtitle'), { rows: 2 }),
];

/** Common "Style" tab applied to every block's section wrapper. */
export const STYLE_DEFAULTS = {
  bg: 'none',
  bgColor: '',
  textColor: '',
  bgImage: '',
  overlay: 60,
  paddingTop: 'lg',
  paddingBottom: 'lg',
  container: 'boxed',
  textAlign: 'start',
  animation: 'fade-up',
  hideOn: 'none',
  anchor: '',
  className: '',
};

const SPACING = [opt('none', 'بدون', 'None'), opt('sm', 'صغير', 'Small'), opt('md', 'متوسط', 'Medium'), opt('lg', 'كبير', 'Large'), opt('xl', 'كبير جدًا', 'X-Large')];

export const STYLE_FIELDS = [
  f.select('bg', L('الخلفية', 'Background'), [opt('none', 'بدون', 'None'), opt('white', 'أبيض', 'White'), opt('cream', 'كريمي', 'Cream'), opt('dark', 'داكن', 'Dark'), opt('brand', 'لون العلامة', 'Brand'), opt('custom', 'لون مخصص', 'Custom color')]),
  f.color('bgColor', L('لون الخلفية', 'Background color'), { show: (s) => s.bg === 'custom' }),
  f.color('textColor', L('لون النص (اختياري)', 'Text color (optional)')),
  f.image('bgImage', L('صورة خلفية', 'Background image')),
  f.number('overlay', L('تعتيم صورة الخلفية %', 'Image overlay %'), { min: 0, max: 95, show: (s) => !!s.bgImage }),
  f.select('paddingTop', L('المسافة العلوية', 'Top spacing'), SPACING),
  f.select('paddingBottom', L('المسافة السفلية', 'Bottom spacing'), SPACING),
  f.select('container', L('عرض المحتوى', 'Content width'), [opt('narrow', 'ضيق', 'Narrow'), opt('boxed', 'عادي', 'Boxed'), opt('wide', 'عريض', 'Wide'), opt('full', 'كامل العرض', 'Full width')]),
  f.select('textAlign', L('محاذاة النص', 'Text align'), ALIGN),
  f.select('animation', L('حركة الظهور', 'Entrance animation'), [opt('none', 'بدون', 'None'), opt('fade-up', 'ظهور لأعلى', 'Fade up'), opt('fade', 'ظهور تدريجي', 'Fade'), opt('zoom', 'تكبير', 'Zoom')]),
  f.select('hideOn', L('إخفاء على', 'Hide on'), [opt('none', 'لا شيء', 'Nothing'), opt('mobile', 'الموبايل', 'Mobile'), opt('desktop', 'الكمبيوتر', 'Desktop')]),
  f.plain('anchor', L('معرّف القسم (للروابط #)', 'Section anchor id (for # links)'), { placeholder: 'contact' }),
  f.plain('className', L('CSS class إضافي', 'Extra CSS class')),
];
