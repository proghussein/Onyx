# Onyx World CMS

نظام إدارة محتوى ثنائي اللغة (عربي / إنجليزي) لشركات الرخام والجرانيت، مبني بـ **React + Node.js**.
A bilingual (Arabic / English) page-builder CMS for a marble & natural stone company, built with **React + Node.js**.

---

## التشغيل السريع · Quick start

المتطلبات: **Node.js 22.13+** (يُفضَّل 24). قاعدة البيانات SQLite مدمجة في Node، فلا حاجة لتثبيت أي قاعدة بيانات.
Requires **Node.js 22.13+** (24 recommended). Uses Node's built-in SQLite — no database server to install.

```bash
npm install
npm run dev
```

| | |
|---|---|
| الموقع · Website | http://localhost:5173 |
| لوحة التحكم · Admin | http://localhost:5173/admin |
| الدخول الافتراضي · Default login | `admin@example.com` / `Admin@12345` |

> ⚠️ دي بيانات التشغيل المحلي فقط. غيّر كلمة المرور فور أول دخول (الملف الشخصي) أو ضع `ADMIN_EMAIL` و`ADMIN_PASSWORD` في ملف `.env` قبل أول تشغيل.
> Change the password after the first login (Profile), or set `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env` before the first run.

عند أول تشغيل تُنشأ قاعدة البيانات تلقائيًا ومعها محتوى تجريبي كامل (صفحات، 12 نوع رخام، مشاريع، قوائم، إعدادات).
On first run the database is created and filled with demo content automatically.

### الإنتاج · Production

```bash
cp .env.example .env      # عدّل SITE_URL و NODE_ENV=production
npm run build             # يبني واجهة React
npm start                 # خادم واحد للموقع + API على PORT (افتراضيًا 4000)
```

في الإنتاج يخدم Node الموقع ولوحة التحكم والـ API من منفذ واحد، ويحقن وسوم SEO (title / description / Open Graph) في كل صفحة، ويولّد `sitemap.xml` و`robots.txt`.
In production Node serves the site, admin and API from one port, injects SEO meta tags server-side and generates `sitemap.xml` / `robots.txt`.

> في الإنتاج يرفض السيرفر إنشاء حساب المدير بكلمة المرور الافتراضية: لازم تحدد `ADMIN_PASSWORD`.
> In production the server refuses to create the admin with the default password: set `ADMIN_PASSWORD`.

### النشر على Render (مجاني) · Deploy to Render (free)

المشروع فيه ملف `render.yaml` جاهز.

1. ارفع المشروع على مستودع GitHub.
2. في [Render](https://dashboard.render.com): **New → Blueprint** واختر المستودع.
3. Render هيطلب منك القيم دي:

   | المتغير | القيمة |
   |---|---|
   | `ADMIN_EMAIL` / `ADMIN_PASSWORD` | حسابك كمدير (كلمة مرور قوية) |
   | `EDITOR_EMAIL` / `EDITOR_PASSWORD` | حساب محرر للعميل (اختياري) |

4. **Apply**. أول بناء بياخد حوالي 3 إلى 5 دقائق، وبعدها الرابط يكون `https://onyx-world-cms.onrender.com` (أو اسم قريب منه).

كل `git push` على `main` بيعمل نشر تلقائي.

**حدود الخطة المجانية · Free plan limits**
- السيرفر بينام بعد 15 دقيقة من غير زيارات، وأول فتح بعدها بياخد حوالي دقيقة.
- القرص مؤقت: مع كل نومة أو نشر جديد قاعدة البيانات والصور المرفوعة بتتمسح، والمحتوى التجريبي والحسابات بتتعمل من جديد من متغيرات البيئة. أي تعديل من لوحة التحكم (حتى تغيير كلمة المرور من الملف الشخصي) مش بيتحفظ.
- لحفظ التعديلات بشكل دائم: خطة مدفوعة مع Persistent Disk مركّب على `/var/data`، وتضيف `DATA_DIR=/var/data/data` و`UPLOAD_DIR=/var/data/uploads`.

The free instance sleeps after 15 idle minutes and its disk is reset on every restart: the demo content and accounts are re-created from the environment variables, and admin edits are not kept. For persistence use a paid plan with a disk and set `DATA_DIR` / `UPLOAD_DIR` to it.

### النشر على RunXBuild · Deploy to RunXBuild (Docker)

المشروع فيه `Dockerfile` جاهز (Node 24)، بيبني الواجهة ويشغّل السيرفر على المنفذ `8080`، وبيحفظ قاعدة البيانات والصور في `/data`.

1. ارفع المشروع على GitHub.
2. في [لوحة RunXBuild](https://dashboard.runxbuild.com): **Web Service** جديد → اربط GitHub واختار المستودع → نوع الخدمة **Docker**.
3. فعّل **Persistent Storage** (بيتركّب على `/data`) عشان التعديلات والصور تفضل بعد إعادة التشغيل.
4. متغيرات البيئة:

   | المتغير | القيمة |
   |---|---|
   | `ADMIN_EMAIL` / `ADMIN_PASSWORD` | حساب المدير (إلزامي، كلمة مرور قوية) |
   | `EDITOR_EMAIL` / `EDITOR_PASSWORD` | حساب محرر للعميل (اختياري) |
   | `JWT_SECRET` | نص عشوائي طويل |
   | `SITE_URL` | رابط الموقع بعد أول نشر (لـ sitemap وروابط المشاركة) |

بدون Persistent Storage الموقع بيشتغل، بس بيرجع للمحتوى التجريبي مع كل إعادة تشغيل.
Without persistent storage the site still runs, but resets to the demo content on every restart.

### إعادة ضبط المحتوى · Reset demo content

```bash
npm run seed    # ⚠️ يحذف كل البيانات ويعيد المحتوى التجريبي · wipes everything
```

البيانات محفوظة في `server/data/` والملفات المرفوعة في `server/uploads/` — هذان المجلدان هما ما يجب نسخه احتياطيًا.
Data lives in `server/data/`, uploads in `server/uploads/` — back up those two folders.

---

## ماذا يستطيع العميل أن يفعل · What the client controls

| القسم | المميزات |
|---|---|
| **الصفحات** | إنشاء/تعديل/نسخ/حذف صفحات، قوالب جاهزة، مسودة/منشور، صفحة رئيسية، SEO لكل صفحة ولكل لغة |
| **منشئ الصفحات** | معاينة حية، سحب وإفلات لترتيب الأقسام، 21 ويدجت، تحرير المحتوى بالعربي والإنجليزي، تبويب تنسيق (خلفية، صورة، مسافات، عرض، حركة)، إخفاء قسم، تراجع/إعادة (Ctrl+Z / Ctrl+Y)، حفظ (Ctrl+S)، معاينة موبايل/تابلت، سجل نسخ مع استرجاع |
| **ويدجت قابلة لإعادة الاستخدام** | حفظ أي قسم كويدجت عام يظهر في عدة صفحات ويُعدَّل من مكان واحد |
| **المجموعات** | المنتجات والمشاريع (أو أي مجموعة جديدة يعرّفها العميل) بحقول مخصصة، وصفحة تفاصيل تلقائية لكل عنصر |
| **القوائم** | قائمة الهيدر والفوتر مع قوائم فرعية |
| **الوسائط** | رفع صور وفيديو وPDF، نص بديل |
| **الإعدادات** | الشعار، الألوان، الخطوط لكل لغة، بيانات التواصل، السوشيال، زر واتساب، الهيدر والفوتر، SEO وGoogle Analytics، CSS مخصص |
| **الرسائل** | استقبال طلبات عروض الأسعار من نماذج الموقع، تصدير CSV |
| **المستخدمون** | مدير (كل الصلاحيات) ومحرر (محتوى فقط) |

### الويدجت المتاحة · Available widgets

Hero, Slider, Section heading, Rich text, Image + text, Call to action, Spacer, Custom HTML, Features, Stats counter, Steps, Testimonials, FAQ, Logos, Gallery, Video, Map, Collection grid (products/projects), Contact form, Contact info, Reusable widget.

---

## للمطورين · For developers

```
server/            Express 5 API + SQLite (node:sqlite)
  src/routes/      public.js (الموقع) · pages, collections, media, misc… (لوحة التحكم)
  src/db/          schema, settings defaults, seed
client/            React 19 + Vite + Tailwind v4
  src/widgets/     مكتبة الويدجت · widget registry
  src/site/        الموقع العام · public site
  src/admin/       لوحة التحكم ومنشئ الصفحات · admin & page builder
```

### إضافة ويدجت جديدة · Adding a widget

كل ويدجت هي كائن واحد: الحقول تولّد نموذج التحرير تلقائيًا في لوحة التحكم.
A widget is one object; its `fields` schema generates the admin form automatically.

```jsx
// client/src/widgets/basic.jsx (or any file in widgets/)
import { Star } from 'lucide-react';
import { L, f } from './fields.js';
import { useI18n } from '../lib/i18n.jsx';

function Notice({ p }) {
  const { tr } = useI18n();          // tr() يختار نص اللغة الحالية
  return <div className="rounded bg-primary/10 p-6 text-lg">{tr(p.text)}</div>;
}

const notice = {
  type: 'notice',
  label: L('تنبيه', 'Notice'),
  description: L('شريط نص مميز', 'Highlighted text bar'),
  icon: Star,
  category: 'content',
  fields: [f.text('text', L('النص', 'Text'))],   // f.text = حقل ثنائي اللغة
  defaults: () => ({ text: L('نص جديد', 'New text') }),
  Component: Notice,
};

export default [/* …existing widgets */, notice];
```

أنواع الحقول: `text`, `textarea`, `rich` (ثنائية اللغة) · `plain`, `number`, `bool`, `select`, `color`, `image`, `gallery`, `link`, `icon`, `code`, `collection`, `global`, `repeater`.

### إضافة لغة · Adding a language

أضف رمز اللغة إلى `LANGS` في `client/src/lib/i18n.jsx` و`server/src/config.js`، وبياناتها في `LANG_META`، وترجمة الواجهة في `client/src/lib/strings.js`.
Add the code to `LANGS` (client `lib/i18n.jsx` and `server/src/config.js`), its entry in `LANG_META`, and UI strings in `lib/strings.js`.

### ملاحظات أمان · Security notes

- ويدجت «كود HTML مخصص» والنص المنسق تعرض HTML كما هو؛ أعطِ صلاحية التحرير لأشخاص موثوقين فقط (مثل صلاحية `unfiltered_html` في WordPress).
  The Custom HTML widget and rich text render raw HTML — only grant editor accounts to trusted people.
- تسجيل الدخول محمي من التخمين، ونماذج الموقع محمية بـ honeypot وتحديد معدل الإرسال.
- مفتاح JWT يُولَّد تلقائيًا في `server/data/.jwt-secret` إن لم يُحدَّد `JWT_SECRET`.
