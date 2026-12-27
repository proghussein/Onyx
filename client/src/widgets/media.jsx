import { useState } from 'react';
import { Images, Video as VideoIcon, Map as MapIcon, Expand } from 'lucide-react';
import { useI18n } from '../lib/i18n.jsx';
import { videoEmbed } from '../lib/content.js';
import { SectionHeading, Lightbox, GRID_COLS, Placeholder } from './ui.jsx';
import { L, f, opt, COLUMNS, headingFields } from './fields.js';

/* --------------------------------- Gallery ------------------------------- */
const ASPECT = { square: 'aspect-square', landscape: 'aspect-[4/3]', portrait: 'aspect-[3/4]', wide: 'aspect-video' };
function Gallery({ p }) {
  const { t } = useI18n();
  const images = p.images || [];
  const [open, setOpen] = useState(null);
  const masonry = p.aspect === 'masonry';
  const cols = { 2: 'sm:columns-2', 3: 'sm:columns-2 lg:columns-3', 4: 'sm:columns-2 lg:columns-4' }[p.columns] || 'sm:columns-3';
  return (
    <>
      <SectionHeading p={p} />
      {!images.length && <Placeholder>{t('widget.noImages')}</Placeholder>}
      <div className={masonry ? `gap-4 ${cols} [&>*]:mb-4` : `grid gap-4 ${GRID_COLS[p.columns] || GRID_COLS[3]}`}>
        {images.map((src, i) => (
          <button
            key={i}
            type="button"
            onClick={() => p.lightbox !== false && setOpen(i)}
            className="group relative block w-full overflow-hidden rounded-cms break-inside-avoid"
          >
            <img src={src} alt="" loading="lazy" className={`w-full object-cover transition duration-700 group-hover:scale-105 ${masonry ? '' : ASPECT[p.aspect] || ASPECT.landscape}`} />
            <span className="absolute inset-0 grid place-items-center bg-black/0 text-white opacity-0 transition group-hover:bg-black/30 group-hover:opacity-100">
              <Expand className="size-7" />
            </span>
          </button>
        ))}
      </div>
      <Lightbox images={images} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />
    </>
  );
}
const gallery = {
  type: 'gallery',
  label: L('معرض صور', 'Image gallery'),
  description: L('شبكة صور مع عرض مكبر', 'Image grid with lightbox'),
  icon: Images,
  category: 'media',
  fields: [
    ...headingFields(),
    f.gallery('images', L('الصور', 'Images')),
    f.select('columns', L('عدد الأعمدة', 'Columns'), COLUMNS([2, 3, 4])),
    f.select('aspect', L('شكل الصور', 'Image shape'), [opt('landscape', 'عرضي', 'Landscape'), opt('square', 'مربع', 'Square'), opt('portrait', 'طولي', 'Portrait'), opt('wide', 'سينمائي', 'Wide'), opt('masonry', 'غير منتظم (Masonry)', 'Masonry')]),
    f.bool('lightbox', L('تكبير عند الضغط', 'Open in lightbox')),
  ],
  defaults: () => ({
    eyebrow: L('', ''),
    title: L('معرض الصور', 'Gallery'),
    subtitle: L('', ''),
    images: ['carrara', 'calacatta', 'nero', 'emperador', 'verde', 'onyx'].map((s) => `/uploads/stone-${s}.svg`),
    columns: '3',
    aspect: 'landscape',
    lightbox: true,
  }),
  Component: Gallery,
};

/* ---------------------------------- Video -------------------------------- */
const RATIO = { '16:9': 'aspect-video', '21:9': 'aspect-[21/9]', '4:3': 'aspect-[4/3]', '9:16': 'aspect-[9/16] max-w-sm mx-auto' };
function Video({ p }) {
  const { t } = useI18n();
  const embed = videoEmbed(p.url);
  return (
    <>
      <SectionHeading p={p} />
      <div className={`overflow-hidden rounded-cms bg-black shadow-2xl ${RATIO[p.aspect] || RATIO['16:9']}`}>
        {!p.url ? (
          <div className="grid size-full place-items-center text-white/60">{t('widget.noVideo')}</div>
        ) : embed ? (
          <iframe src={embed} title="video" className="size-full" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowFullScreen loading="lazy" />
        ) : (
          <video src={p.url} poster={p.poster || undefined} controls playsInline className="size-full object-cover" />
        )}
      </div>
    </>
  );
}
const video = {
  type: 'video',
  label: L('فيديو', 'Video'),
  description: L('يوتيوب أو فيميو أو ملف فيديو', 'YouTube, Vimeo or a video file'),
  icon: VideoIcon,
  category: 'media',
  fields: [
    ...headingFields(),
    f.plain('url', L('رابط الفيديو (YouTube / Vimeo / mp4)', 'Video URL (YouTube / Vimeo / mp4)'), { placeholder: 'https://youtube.com/watch?v=...' }),
    f.image('poster', L('صورة الغلاف (للملفات)', 'Poster image (files only)')),
    f.select('aspect', L('الأبعاد', 'Aspect ratio'), [opt('16:9', '16:9', '16:9'), opt('21:9', '21:9', '21:9'), opt('4:3', '4:3', '4:3'), opt('9:16', '9:16 طولي', '9:16 vertical')]),
  ],
  defaults: () => ({ eyebrow: L('', ''), title: L('شاهد مصنعنا', 'Inside our factory'), subtitle: L('', ''), url: '', poster: '', aspect: '16:9' }),
  Component: Video,
};

/* ----------------------------------- Map --------------------------------- */
function MapW({ p }) {
  const src = p.embedUrl || (p.address ? `https://www.google.com/maps?q=${encodeURIComponent(p.address)}&output=embed` : '');
  if (!src) return <Placeholder>Google Maps</Placeholder>;
  return (
    <iframe
      src={src}
      title="map"
      loading="lazy"
      className={`block w-full border-0 ${p.grayscale ? 'grayscale' : ''}`}
      style={{ height: Number(p.height) || 450 }}
      referrerPolicy="no-referrer-when-downgrade"
    />
  );
}
const map = {
  type: 'map',
  label: L('خريطة', 'Map'),
  description: L('خريطة جوجل لموقعك', 'Google map of your location'),
  icon: MapIcon,
  category: 'media',
  style: { container: 'full', paddingTop: 'none', paddingBottom: 'none', animation: 'none' },
  fields: [
    f.plain('address', L('العنوان (بحث تلقائي)', 'Address (auto search)'), { placeholder: 'Shaq El Thoban, Cairo' }),
    f.plain('embedUrl', L('أو رابط تضمين جوجل', 'Or Google embed URL')),
    f.number('height', L('الارتفاع (px)', 'Height (px)'), { min: 200, max: 900 }),
    f.bool('grayscale', L('أبيض وأسود', 'Grayscale')),
  ],
  defaults: () => ({ address: 'Shaq El Thoban, Cairo, Egypt', embedUrl: '', height: 450, grayscale: true }),
  Component: MapW,
};

export default [gallery, video, map];
