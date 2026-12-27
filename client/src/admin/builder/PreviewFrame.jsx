import { useEffect, useRef, useState } from 'react';

const WIDTH = { desktop: '100%', tablet: '820px', mobile: '390px' };

/** Same-origin iframe running /preview; state is pushed with postMessage. */
export default function PreviewFrame({ page, lang, device, selectedId, onSelect, chromeless, scrollTo }) {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const post = (msg) => ref.current?.contentWindow?.postMessage(msg, window.location.origin);

  useEffect(() => {
    const onMsg = (e) => {
      if (e.origin !== window.location.origin || e.source !== ref.current?.contentWindow) return;
      if (e.data?.type === 'cms:ready') setReady(true);
      if (e.data?.type === 'cms:select') onSelectRef.current?.(e.data.id);
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  useEffect(() => {
    if (ready) post({ type: 'cms:state', payload: { page, lang, selectedId, chromeless } });
  }, [ready, page, lang, selectedId, chromeless]);

  useEffect(() => {
    if (ready && scrollTo?.id) setTimeout(() => post({ type: 'cms:scroll', id: scrollTo.id }), 60);
  }, [ready, scrollTo]);

  return (
    <div className="admin-scroll flex flex-1 justify-center overflow-auto bg-zinc-200/70 p-3 md:p-5">
      <iframe
        ref={ref}
        src="/preview"
        title="preview"
        style={{ width: WIDTH[device] || '100%' }}
        className="h-full min-h-[600px] rounded-lg bg-white shadow-xl ring-1 ring-black/5 transition-[width] duration-300"
      />
    </div>
  );
}
