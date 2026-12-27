import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { get } from '../lib/api.js';
import { useI18n, tr } from '../lib/i18n.jsx';
import { BlockList } from '../widgets/BlockRenderer.jsx';
import { useSite, useMeta, useLayout, startsWithHero } from './SiteContext.jsx';
import { SiteChrome, FullLoader } from './SiteLayout.jsx';
import NotFound from './NotFound.jsx';

export default function PageView({ home = false }) {
  const { slug } = useParams();
  const { lang } = useI18n();
  const { settings } = useSite();
  const { setOverlay } = useLayout();
  const { data: page, isLoading, isError } = useQuery({
    queryKey: ['page', home ? '__home' : slug],
    queryFn: () => get(home ? '/public/home' : `/public/pages/${encodeURIComponent(slug)}`),
    retry: false,
  });

  useEffect(() => {
    localStorage.setItem('site_lang', lang);
  }, [lang]);

  const opts = page?.options || {};
  const overlay = !!page && (opts.headerStyle === 'transparent' || (opts.headerStyle !== 'solid' && startsWithHero(page.blocks)));
  useEffect(() => setOverlay(overlay), [overlay, setOverlay]);

  useMeta(
    {
      title: page ? (home ? '' : tr(page.seo?.title, lang) || tr(page.title, lang)) : '',
      description: page ? tr(page.seo?.description, lang) : '',
    },
    settings,
    lang,
  );

  if (isLoading) return <FullLoader />;
  if (isError || !page) return <NotFound />;
  return (
    <SiteChrome hideHeader={opts.hideHeader} hideFooter={opts.hideFooter}>
      <BlockList blocks={page.blocks} />
    </SiteChrome>
  );
}
