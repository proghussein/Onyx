import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../lib/i18n.jsx';
import { useLayout } from './SiteContext.jsx';
import { SiteChrome } from './SiteLayout.jsx';

export default function NotFound() {
  const { t, lang } = useI18n();
  const { setOverlay } = useLayout();
  useEffect(() => setOverlay(false), [setOverlay]);
  return (
    <SiteChrome>
      <div className="mx-auto grid min-h-[60vh] max-w-xl place-items-center px-5 py-24 text-center">
        <div>
          <div className="font-heading text-8xl text-brand">404</div>
          <h1 className="mt-4 font-heading text-3xl">{t('notFound.title')}</h1>
          <p className="mt-3 opacity-60">{t('notFound.text')}</p>
          <Link to={`/${lang}`} className="mt-8 inline-block rounded-cms bg-ink px-7 py-3.5 font-semibold text-white">
            {t('notFound.home')}
          </Link>
        </div>
      </div>
    </SiteChrome>
  );
}
