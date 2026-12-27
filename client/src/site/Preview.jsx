import { useEffect, useState } from 'react';
import { I18nProvider, useDocumentLang } from '../lib/i18n.jsx';
import { BlockList } from '../widgets/BlockRenderer.jsx';
import { useBootstrap, useTheme, LayoutProvider, useLayout, startsWithHero } from './SiteContext.jsx';
import { SiteChrome, FullLoader } from './SiteLayout.jsx';

/**
 * Live preview rendered inside the page-builder iframe.
 * The builder posts the unsaved page state here; clicking a block posts its id back.
 */
export default function Preview() {
  const [state, setState] = useState(null);
  const { isLoading } = useBootstrap();

  useEffect(() => {
    const onMessage = (e) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      const msg = e.data || {};
      if (msg.type === 'cms:state') setState(msg.payload);
      if (msg.type === 'cms:scroll') {
        const el = document.querySelector(`[data-block="${msg.id}"]`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    window.addEventListener('message', onMessage);
    window.parent.postMessage({ type: 'cms:ready' }, window.location.origin);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  if (!state || isLoading) return <FullLoader />;
  return (
    <I18nProvider lang={state.lang}>
      <LayoutProvider>
        <PreviewBody state={state} />
      </LayoutProvider>
    </I18nProvider>
  );
}

function PreviewBody({ state }) {
  const { data } = useBootstrap();
  const { setOverlay } = useLayout();
  useDocumentLang(state.lang);
  useTheme(data?.settings, state.lang);
  const page = state.page || {};
  const opts = page.options || {};
  const overlay = !state.chromeless && (opts.headerStyle === 'transparent' || (opts.headerStyle !== 'solid' && startsWithHero(page.blocks)));
  useEffect(() => setOverlay(overlay), [overlay, setOverlay]);

  // Links inside the preview must not navigate away
  useEffect(() => {
    const stop = (e) => {
      if (e.target.closest('a')) e.preventDefault();
    };
    document.addEventListener('click', stop, true);
    return () => document.removeEventListener('click', stop, true);
  }, []);

  const select = (id) => window.parent.postMessage({ type: 'cms:select', id }, window.location.origin);
  const blocks = <BlockList blocks={page.blocks || []} editMode selectedId={state.selectedId} onSelect={select} />;
  if (state.chromeless) return <div className="site min-h-svh">{blocks}</div>;
  return (
    <SiteChrome hideHeader={opts.hideHeader} hideFooter={opts.hideFooter}>
      {page.blocks?.length ? blocks : <EmptyCanvas lang={state.lang} />}
    </SiteChrome>
  );
}

function EmptyCanvas({ lang }) {
  return (
    <div className="mx-auto my-24 max-w-lg rounded-2xl border-2 border-dashed border-zinc-300 p-16 text-center text-zinc-500">
      {lang === 'ar' ? 'الصفحة فارغة — أضف أول ويدجت من القائمة الجانبية' : 'This page is empty — add your first widget from the side panel'}
    </div>
  );
}
