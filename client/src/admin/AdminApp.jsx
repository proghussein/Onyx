import { createContext, useContext, useState } from 'react';
import { Route, Routes, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { I18nProvider, useDocumentLang, isLang, dirOf } from '../lib/i18n.jsx';
import { AuthProvider, RequireAuth } from './auth.jsx';
import { ConfirmProvider } from './ui.jsx';
import AdminLayout from './AdminLayout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import PagesList from './pages/PagesList.jsx';
import GlobalsList from './pages/GlobalsList.jsx';
import { CollectionsList, CollectionSchema } from './pages/Collections.jsx';
import { EntriesList, EntryEdit } from './pages/Entries.jsx';
import MediaLibrary from './pages/MediaLibrary.jsx';
import Menus from './pages/Menus.jsx';
import Settings from './pages/Settings.jsx';
import Messages from './pages/Messages.jsx';
import Users from './pages/Users.jsx';
import Profile from './pages/Profile.jsx';
import PageBuilder from './builder/PageBuilder.jsx';

const AdminLangCtx = createContext({ lang: 'ar', setLang: () => {} });
export const useAdminLang = () => useContext(AdminLangCtx);

export default function AdminApp() {
  const [lang, setLangState] = useState(() => (isLang(localStorage.getItem('admin_lang')) ? localStorage.getItem('admin_lang') : 'ar'));
  const setLang = (l) => {
    localStorage.setItem('admin_lang', l);
    setLangState(l);
  };
  useDocumentLang(lang);
  return (
    <AdminLangCtx.Provider value={{ lang, setLang }}>
      <I18nProvider lang={lang}>
        <AuthProvider>
          <ConfirmProvider>
            <div className="admin min-h-svh bg-zinc-50 text-zinc-900">
              <Routes>
                <Route path="login" element={<Login />} />
                <Route
                  path="builder/:kind/:id"
                  element={
                    <RequireAuth>
                      <PageBuilder />
                    </RequireAuth>
                  }
                />
                <Route
                  element={
                    <RequireAuth>
                      <AdminLayout />
                    </RequireAuth>
                  }
                >
                  <Route index element={<Dashboard />} />
                  <Route path="pages" element={<PagesList />} />
                  <Route path="globals" element={<GlobalsList />} />
                  <Route path="collections" element={<CollectionsList />} />
                  <Route path="collections/:cid/schema" element={<CollectionSchema />} />
                  <Route path="collections/:cid" element={<EntriesList />} />
                  <Route path="collections/:cid/entries/:eid" element={<EntryEdit />} />
                  <Route path="media" element={<MediaLibrary />} />
                  <Route path="menus" element={<Menus />} />
                  <Route path="messages" element={<Messages />} />
                  <Route path="profile" element={<Profile />} />
                  <Route
                    path="settings"
                    element={
                      <RequireAuth role="admin">
                        <Settings />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="users"
                    element={
                      <RequireAuth role="admin">
                        <Users />
                      </RequireAuth>
                    }
                  />
                  <Route path="*" element={<Navigate to="/admin" replace />} />
                </Route>
              </Routes>
              <Toaster position={dirOf(lang) === 'rtl' ? 'bottom-left' : 'bottom-right'} richColors dir={dirOf(lang)} />
            </div>
          </ConfirmProvider>
        </AuthProvider>
      </I18nProvider>
    </AdminLangCtx.Provider>
  );
}
