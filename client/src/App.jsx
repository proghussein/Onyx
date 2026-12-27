import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import SiteLayout, { RootRedirect, FullLoader } from './site/SiteLayout.jsx';
import PageView from './site/PageView.jsx';
import EntryView from './site/EntryView.jsx';
import NotFound from './site/NotFound.jsx';
import Preview from './site/Preview.jsx';

// The admin panel is code-split so visitors never download it.
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'));

export default function App() {
  return (
    <Routes>
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<FullLoader />}>
            <AdminApp />
          </Suspense>
        }
      />
      <Route path="/preview" element={<Preview />} />
      <Route path="/" element={<RootRedirect />} />
      <Route path="/:lang" element={<SiteLayout />}>
        <Route index element={<PageView home />} />
        <Route path=":slug" element={<PageView />} />
        <Route path=":collection/:entry" element={<EntryView />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
