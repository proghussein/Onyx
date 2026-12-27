import { Component as ReactComponent, useEffect, useRef } from 'react';
import { EyeOff } from 'lucide-react';
import { WIDGETS } from './index.js';
import { STYLE_DEFAULTS } from './fields.js';
import { useI18n } from '../lib/i18n.jsx';

const PT = { none: 'pt-0', sm: 'pt-10', md: 'pt-16 md:pt-20', lg: 'pt-20 md:pt-28', xl: 'pt-28 md:pt-40' };
const PB = { none: 'pb-0', sm: 'pb-10', md: 'pb-16 md:pb-20', lg: 'pb-20 md:pb-28', xl: 'pb-28 md:pb-40' };
const BG = { none: '', white: 'bg-white text-body', cream: 'bg-cream text-body', dark: 'bg-ink text-white', brand: 'bg-brand text-white', custom: '' };
const CONTAINER = { narrow: 'mx-auto max-w-4xl px-5 md:px-8', boxed: 'mx-auto max-w-7xl px-5 md:px-8', wide: 'mx-auto max-w-[1600px] px-5 md:px-8', full: 'w-full' };
const ANIM = { 'fade-up': 'reveal', fade: 'reveal reveal-fade', zoom: 'reveal reveal-zoom' };

function useReveal(enabled) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add('is-visible');
          io.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [enabled]);
  return ref;
}

class BlockBoundary extends ReactComponent {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error)
      return this.props.editMode ? <div className="m-4 rounded border border-red-300 bg-red-50 p-4 text-sm text-red-700">Widget error: {String(this.state.error.message)}</div> : null;
    return this.props.children;
  }
}

/** The section wrapper that applies the "Style" tab of every block. */
function Section({ block, def, children }) {
  const s = { ...STYLE_DEFAULTS, ...(def.style || {}), ...(block.style || {}) };
  const ref = useReveal(s.animation !== 'none');
  const style = {};
  if (s.bg === 'custom' && s.bgColor) style.backgroundColor = s.bgColor;
  if (s.textColor) style.color = s.textColor;
  const hide = s.hideOn === 'mobile' ? 'max-md:hidden' : s.hideOn === 'desktop' ? 'md:hidden' : '';
  return (
    <section id={s.anchor || undefined} className={`relative ${BG[s.bg] || ''} ${s.bgImage ? 'overflow-hidden text-white' : ''} ${hide} ${s.className || ''}`} style={style}>
      {s.bgImage && (
        <>
          <img src={s.bgImage} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" />
          <div className="absolute inset-0 bg-black" style={{ opacity: (Number(s.overlay) || 0) / 100 }} />
        </>
      )}
      <div ref={ref} className={`relative ${PT[s.paddingTop] ?? PT.lg} ${PB[s.paddingBottom] ?? PB.lg} ${CONTAINER[s.container] || CONTAINER.boxed} ${s.textAlign === 'center' ? 'text-center' : ''} ${ANIM[s.animation] || ''}`}>
        {children}
      </div>
    </section>
  );
}

function Block({ block, editMode, selected, onSelect, depth }) {
  const { tr } = useI18n();
  const def = WIDGETS[block.type];
  if (!def) return editMode ? <div className="m-4 rounded border border-amber-300 bg-amber-50 p-4 text-sm">Unknown widget: {block.type}</div> : null;
  const C = def.Component;
  const content = <C p={block.props || {}} block={block} editMode={editMode} depth={depth} />;
  const inner = def.bare ? content : <Section block={block} def={def}>{content}</Section>;

  if (!editMode) return <BlockBoundary>{inner}</BlockBoundary>;
  return (
    <div
      data-block={block.id}
      className={`cms-block cms-block-edit ${selected ? 'cms-block-selected' : ''} ${block.hidden ? 'cms-block-hidden' : ''}`}
      onClickCapture={(e) => {
        // In the builder: clicking selects the block instead of following links / submitting forms
        if (e.target.closest('a,button,input,textarea,select,summary')) e.preventDefault();
        onSelect?.(block.id);
      }}
    >
      {selected && (
        <div className="pointer-events-none absolute start-2 top-2 z-40 flex items-center gap-1 rounded bg-blue-500 px-2 py-0.5 text-[11px] font-semibold text-white shadow">
          {block.hidden && <EyeOff className="size-3" />} {tr(def.label)}
        </div>
      )}
      <BlockBoundary editMode>{inner}</BlockBoundary>
    </div>
  );
}

export function BlockList({ blocks = [], editMode = false, selectedId, onSelect, depth = 0 }) {
  return blocks
    .filter((b) => editMode || !b.hidden)
    .map((b) => <Block key={b.id} block={b} editMode={editMode && depth === 0} selected={b.id === selectedId} onSelect={onSelect} depth={depth} />);
}
