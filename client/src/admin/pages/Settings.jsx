import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Settings as SettingsIcon, Save, Globe, Phone, Share2, Palette, PanelTop, PanelBottom, Search, Code, Boxes } from 'lucide-react';
import { get, put, errMsg } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { L, f, opt } from '../../widgets/fields.js';
import { Button, Card, PageHeader, Loading, Tabs } from '../ui.jsx';
import { SchemaForm } from '../fields/FieldInput.jsx';

const FONTS_EN = ['Playfair Display', 'Cormorant Garamond', 'Inter', 'Montserrat'].map((x) => opt(x, x, x));
const FONTS_AR = ['Cairo', 'Tajawal', 'Noto Kufi Arabic', 'Amiri'].map((x) => opt(x, x, x));

/* Settings are described as field schemas, rendered with the same form engine as widgets. */
const SECTIONS = [
  {
    key: 'general',
    icon: Globe,
    label: L('عام', 'General'),
    fields: [
      f.text('siteName', L('اسم الموقع', 'Site name')),
      f.text('tagline', L('الشعار النصي', 'Tagline')),
      f.image('logo', L('اللوجو (للخلفيات الفاتحة)', 'Logo (light backgrounds)')),
      f.image('logoLight', L('اللوجو الفاتح (للخلفيات الداكنة)', 'Light logo (dark backgrounds)')),
      f.image('favicon', L('أيقونة المتصفح', 'Favicon')),
      f.select('defaultLang', L('اللغة الافتراضية للموقع', 'Default site language'), [opt('ar', 'العربية', 'Arabic'), opt('en', 'الإنجليزية', 'English')]),
      f.bool('whatsappButton', L('زر واتساب العائم', 'Floating WhatsApp button')),
    ],
  },
  {
    key: 'contact',
    icon: Phone,
    label: L('بيانات التواصل', 'Contact'),
    path: 'contact',
    fields: [
      f.plain('phone', L('الهاتف', 'Phone')),
      f.plain('phone2', L('هاتف إضافي', 'Second phone')),
      f.plain('whatsapp', L('رقم واتساب (بالكود الدولي)', 'WhatsApp number (international)')),
      f.plain('email', L('البريد الإلكتروني', 'Email')),
      f.textarea('address', L('العنوان', 'Address'), { rows: 2 }),
      f.text('hours', L('مواعيد العمل', 'Working hours')),
      f.plain('mapEmbed', L('رابط تضمين خريطة جوجل', 'Google Maps embed URL')),
    ],
  },
  {
    key: 'social',
    icon: Share2,
    label: L('السوشيال ميديا', 'Social'),
    path: 'social',
    fields: ['facebook', 'instagram', 'x', 'youtube', 'linkedin', 'tiktok'].map((k) => f.plain(k, L(k, k), { placeholder: 'https://' })),
  },
  {
    key: 'theme',
    icon: Palette,
    label: L('الألوان والخطوط', 'Theme'),
    path: 'theme',
    fields: [
      f.color('primary', L('اللون الأساسي (العلامة)', 'Brand color')),
      f.color('dark', L('اللون الداكن', 'Dark color')),
      f.color('light', L('اللون الفاتح (الخلفيات)', 'Light color (backgrounds)')),
      f.color('text', L('لون النص', 'Text color')),
      f.select('fontHeadingAr', L('خط العناوين (عربي)', 'Heading font (Arabic)'), FONTS_AR),
      f.select('fontBodyAr', L('خط النصوص (عربي)', 'Body font (Arabic)'), FONTS_AR),
      f.select('fontHeadingEn', L('خط العناوين (إنجليزي)', 'Heading font (English)'), FONTS_EN),
      f.select('fontBodyEn', L('خط النصوص (إنجليزي)', 'Body font (English)'), FONTS_EN),
      f.select('radius', L('استدارة الحواف', 'Corner radius'), [opt('none', 'بدون', 'None'), opt('sm', 'صغيرة', 'Small'), opt('md', 'متوسطة', 'Medium'), opt('lg', 'كبيرة', 'Large'), opt('xl', 'كبيرة جدًا', 'X-Large')]),
    ],
  },
  {
    key: 'header',
    icon: PanelTop,
    label: L('الهيدر', 'Header'),
    path: 'header',
    fields: [
      f.bool('sticky', L('هيدر ثابت أثناء التمرير', 'Sticky header')),
      f.bool('transparentOnHero', L('شفاف فوق الواجهة الرئيسية', 'Transparent over hero')),
      f.bool('showLangSwitch', L('إظهار تبديل اللغة', 'Show language switch')),
      f.bool('ctaShow', L('إظهار زر الهيدر', 'Show header button')),
      f.text('ctaLabel', L('نص الزر', 'Button label'), { show: (v) => v.ctaShow }),
      f.link('ctaLink', L('رابط الزر', 'Button link'), { show: (v) => v.ctaShow }),
    ],
  },
  {
    key: 'footer',
    icon: PanelBottom,
    label: L('الفوتر', 'Footer'),
    path: 'footer',
    fields: [f.textarea('about', L('نبذة عن الشركة', 'About text')), f.text('copyright', L('حقوق النشر ({year} = السنة)', 'Copyright ({year} = year)')), f.bool('showContact', L('إظهار بيانات التواصل', 'Show contact details'))],
  },
  {
    key: 'entry',
    icon: Boxes,
    label: L('صفحات المنتجات', 'Item pages'),
    path: 'entry',
    fields: [f.link('quoteLink', L('رابط زر "اطلب عرض سعر"', '"Request a quote" link')), f.bool('showWhatsapp', L('زر الاستفسار عبر واتساب', 'WhatsApp enquiry button')), f.bool('showRelated', L('إظهار عناصر مشابهة', 'Show related items'))],
  },
  {
    key: 'seo',
    icon: Search,
    label: L('SEO والتحليلات', 'SEO & analytics'),
    path: 'seo',
    fields: [
      f.text('titleSuffix', L('لاحقة العنوان', 'Title suffix')),
      f.textarea('description', L('الوصف الافتراضي', 'Default description'), { rows: 3 }),
      f.image('ogImage', L('صورة المشاركة الافتراضية', 'Default share image')),
      f.plain('gaId', L('Google Analytics ID', 'Google Analytics ID'), { placeholder: 'G-XXXXXXX' }),
    ],
  },
  { key: 'advanced', icon: Code, label: L('متقدم', 'Advanced'), fields: [f.code('customCss', L('CSS مخصص', 'Custom CSS'))] },
];

export default function Settings() {
  const { t, tr } = useI18n();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['admin', 'settings'], queryFn: () => get('/admin/settings') });
  const [s, setS] = useState(null);
  const [tab, setTab] = useState('general');
  const [busy, setBusy] = useState(false);
  useEffect(() => data && setS(data), [data]);
  if (isLoading || !s) return <Loading />;
  const section = SECTIONS.find((x) => x.key === tab);
  const value = section.path ? s[section.path] || {} : s;
  const onChange = (v) => setS(section.path ? { ...s, [section.path]: v } : v);

  const save = async () => {
    setBusy(true);
    try {
      const res = await put('/admin/settings', s);
      setS(res);
      qc.invalidateQueries({ queryKey: ['bootstrap'] });
      qc.invalidateQueries({ queryKey: ['admin', 'settings'] });
      toast.success(t('common.saved'));
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader icon={SettingsIcon} title={t('nav.settings')} subtitle={t('settings.sub')} actions={<Button icon={Save} loading={busy} onClick={save}>{t('common.save')}</Button>} />
      <Tabs className="mb-6" value={tab} onChange={setTab} tabs={SECTIONS.map((x) => ({ key: x.key, label: tr(x.label), icon: x.icon }))} />
      <Card className="max-w-3xl p-6">
        <SchemaForm key={tab} fields={section.fields} value={value} onChange={onChange} lang="ar" bothLangs />
      </Card>
    </div>
  );
}
