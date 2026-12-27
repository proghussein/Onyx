import { useEffect } from 'react';
import { Navigate, Outlet, useLocation, useParams } from 'react-router-dom';
import { Gem } from 'lucide-react';
import { I18nProvider, isLang, useDocumentLang, DEFAULT_LANG } from '../lib/i18n.jsx';
import { useBootstrap, useTheme, LayoutProvider, useLayout } from './SiteContext.jsx';
import Header from './Header.jsx';
import Footer, { WhatsAppFloat } from './Footer.jsx';

export function FullLoader() {
  return (
    <div className="grid min-h-svh place-items-center bg-white">
      <Gem className="size-10 animate-pulse text-brand" strokeWidth={1.2} />
    </div>
  );
}

/** Header + content + footer, shared by the public site and the builder preview. */
export function SiteChrome({ children, hideHeader, hideFooter }) {
  const { overlay } = useLayout();
  return (
    <div className="site flex min-h-svh flex-col">
      {!hideHeader && <Header overlay={overlay} />}
      <main className={`flex-1 ${!hideHeader && !overlay ? 'pt-20' : ''}`}>{children}</main>
      {!hideFooter && <Footer />}
      <WhatsAppFloat />
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Themed({ lang, children }) {
  const { data } = useBootstrap();
  useDocumentLang(lang);
  useTheme(data?.settings, lang);
  return children;
}

export default function SiteLayout() {
  const { lang } = useParams();
  const { data, isLoading } = useBootstrap();
  if (!isLang(lang)) return <Navigate to={`/${data?.settings?.defaultLang || DEFAULT_LANG}`} replace />;
  return (
    <I18nProvider lang={lang}>
      <Themed lang={lang}>
        <LayoutProvider>
          <ScrollToTop />
          {isLoading ? <FullLoader /> : <LayoutOutlet />}
        </LayoutProvider>
      </Themed>
    </I18nProvider>
  );
}

function LayoutOutlet() {
  return <Outlet />;
}

export function RootRedirect() {
  const { data, isLoading } = useBootstrap();
  if (isLoading) return <FullLoader />;
  const preferred = localStorage.getItem('site_lang');
  const lang = isLang(preferred) ? preferred : data?.settings?.defaultLang || DEFAULT_LANG;
  return <Navigate to={`/${lang}`} replace />;
}
