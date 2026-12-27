import basic from './basic.jsx';
import sections from './sections.jsx';
import media from './media.jsx';
import data from './data.jsx';
import { L } from './fields.js';

/**
 * Widget registry. To add a new widget: create { type, label, icon, category, fields, defaults, Component }
 * and add it to one of the arrays above — it instantly appears in the page builder.
 */
export const WIDGET_LIST = [...basic, ...sections, ...media, ...data];
export const WIDGETS = Object.fromEntries(WIDGET_LIST.map((w) => [w.type, w]));

export const WIDGET_CATEGORIES = [
  { key: 'all', label: L('الكل', 'All') },
  { key: 'hero', label: L('واجهات', 'Heroes') },
  { key: 'content', label: L('محتوى', 'Content') },
  { key: 'collections', label: L('مجموعات', 'Collections') },
  { key: 'media', label: L('وسائط', 'Media') },
  { key: 'forms', label: L('تواصل', 'Contact') },
  { key: 'layout', label: L('تنسيق', 'Layout') },
  { key: 'advanced', label: L('متقدم', 'Advanced') },
];
