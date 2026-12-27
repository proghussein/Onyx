import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useI18n } from '../lib/i18n.jsx';
import { resolveHref } from '../lib/content.js';

export function SmartLink({ to, children, className = '', ...rest }) {
  const { lang } = useI18n();
  const r = resolveHref(to, lang);
  if (!r) return <span className={className}>{children}</span>;
  if (r.external)
    return (
      <a href={r.href} className={className} {...(r.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>
        {children}
      </a>
    );
  return (
    <Link to={r.href} className={className} {...rest}>
      {children}
    </Link>
  );
}

const BTN = {
  primary: 'bg-brand text-white hover:brightness-110 shadow-lg shadow-black/10',
  dark: 'bg-ink text-white hover:bg-black',
  light: 'bg-white text-ink hover:bg-cream',
  outline: 'border border-current hover:bg-current/10',
  ghost: 'px-0! py-0! underline-offset-8 hover:underline',
};

export function Btn({ to, label, variant = 'primary', className = '', icon: IconC }) {
  if (!label) return null;
  return (
    <SmartLink
      to={to}
      className={`group inline-flex items-center justify-center gap-2 rounded-cms px-7 py-3.5 text-sm font-semibold tracking-wide transition duration-300 ${BTN[variant] || BTN.primary} ${className}`}
    >
      {label}
      {IconC && <IconC className="size-4 transition group-hover:translate-x-0.5 rtl:-scale-x-100" />}
    </SmartLink>
  );
}

export function Eyebrow({ children, center }) {
  if (!children) return null;
  return (
    <div className={`eyebrow mb-4 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.28em] text-brand ${center ? 'justify-center' : ''}`}>
      <span className="h-px w-8 bg-current" />
      {children}
      {center && <span className="h-px w-8 bg-current" />}
    </div>
  );
}

export function SectionHeading({ p, align, className = '' }) {
  const { tr } = useI18n();
  const e = tr(p.eyebrow);
  const t = tr(p.title);
  const s = tr(p.subtitle);
  if (!e && !t && !s) return null;
  const center = (align || p.align || 'center') === 'center';
  return (
    <div className={`mb-12 max-w-3xl md:mb-16 ${center ? 'mx-auto text-center' : ''} ${className}`}>
      <Eyebrow center={center}>{e}</Eyebrow>
      {t && <h2 className="font-heading text-3xl leading-tight md:text-5xl">{t}</h2>}
      {s && <p className="mt-5 text-lg leading-relaxed opacity-70">{s}</p>}
    </div>
  );
}

export function useInView(options = { threshold: 0.2 }) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setInView(true);
        io.disconnect();
      }
    }, options);
    io.observe(el);
    return () => io.disconnect();
  }, [inView]); // eslint-disable-line react-hooks/exhaustive-deps
  return [ref, inView];
}

export function Lightbox({ images, index, onClose, onIndex }) {
  const { dir } = useI18n();
  useEffect(() => {
    if (index == null) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      const next = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
      const prev = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
      if (e.key === next) onIndex((index + 1) % images.length);
      if (e.key === prev) onIndex((index - 1 + images.length) % images.length);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [index, images.length, dir, onClose, onIndex]);
  if (index == null) return null;
  return (
    <div className="fixed inset-0 z-[100] flex animate-fade-in items-center justify-center bg-black/95 p-4" onClick={onClose}>
      <button className="absolute end-5 top-5 rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white" aria-label="Close">
        <X className="size-7" />
      </button>
      {images.length > 1 && (
        <>
          <button
            className="absolute start-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white hover:bg-white/20"
            onClick={(e) => {
              e.stopPropagation();
              onIndex((index - 1 + images.length) % images.length);
            }}
          >
            <ChevronLeft className="size-6 rtl:-scale-x-100" />
          </button>
          <button
            className="absolute end-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white hover:bg-white/20"
            onClick={(e) => {
              e.stopPropagation();
              onIndex((index + 1) % images.length);
            }}
          >
            <ChevronRight className="size-6 rtl:-scale-x-100" />
          </button>
        </>
      )}
      <img src={images[index]} alt="" className="max-h-[88vh] max-w-[92vw] object-contain shadow-2xl" onClick={(e) => e.stopPropagation()} />
      <div className="absolute bottom-5 text-sm text-white/60">
        {index + 1} / {images.length}
      </div>
    </div>
  );
}

export const GRID_COLS = {
  1: 'grid-cols-1',
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-2 lg:grid-cols-3',
  4: 'sm:grid-cols-2 lg:grid-cols-4',
  5: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5',
  6: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6',
};

export function Placeholder({ children }) {
  return <div className="rounded-cms border-2 border-dashed border-current/20 p-10 text-center text-sm opacity-60">{children}</div>;
}
