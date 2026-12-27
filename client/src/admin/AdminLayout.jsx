import { useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { LayoutDashboard, FileText, Puzzle, Database, Images, Menu as MenuIcon, Inbox, Users, Settings, LogOut, ExternalLink, Gem, Languages, X, UserCog, ChevronDown } from 'lucide-react';
import { get } from '../lib/api.js';
import { useI18n, LANGS, LANG_META } from '../lib/i18n.jsx';
import { useAuth } from './auth.jsx';
import { useAdminLang } from './AdminApp.jsx';
import { Icon } from '../widgets/icons.jsx';
import { cx } from './ui.jsx';

function NavItem({ to, icon: I, children, badge, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cx('flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition', isActive ? 'bg-white/10 text-white' : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-100')
      }
    >
      {I && <I className="size-[18px] shrink-0" />}
      <span className="flex-1 truncate">{children}</span>
      {badge ? <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-zinc-950">{badge}</span> : null}
    </NavLink>
  );
}

function Sidebar({ onNavigate }) {
  const { t, tr } = useI18n();
  const { isAdmin } = useAuth();
  const { data: stats } = useQuery({ queryKey: ['admin', 'stats'], queryFn: () => get('/admin/stats'), refetchInterval: 60_000 });
  const { data: collections = [] } = useQuery({ queryKey: ['admin', 'collections'], queryFn: () => get('/admin/collections') });
  const { data: boot } = useQuery({ queryKey: ['bootstrap'], queryFn: () => get('/public/bootstrap') });
  return (
    <div className="flex h-full flex-col bg-zinc-950" onClick={(e) => e.target.closest('a') && onNavigate?.()}>
      <Link to="/admin" className="flex h-16 items-center gap-3 border-b border-white/5 px-5">
        <span className="grid size-9 place-items-center rounded-lg bg-gradient-to-br from-amber-400 to-amber-700 text-white">
          <Gem className="size-5" strokeWidth={1.8} />
        </span>
        <div className="leading-tight">
          <div className="text-sm font-bold text-white">{tr(boot?.settings?.siteName) || 'CMS'}</div>
          <div className="text-[11px] text-zinc-500">{t('nav.cms')}</div>
        </div>
      </Link>
      <nav className="admin-scroll flex-1 space-y-6 overflow-y-auto px-3 py-5">
        <div className="space-y-0.5">
          <NavItem to="/admin" end icon={LayoutDashboard}>
            {t('nav.dashboard')}
          </NavItem>
          <NavItem to="/admin/pages" icon={FileText}>
            {t('nav.pages')}
          </NavItem>
          <NavItem to="/admin/globals" icon={Puzzle}>
            {t('nav.globals')}
          </NavItem>
          <NavItem to="/admin/menus" icon={MenuIcon}>
            {t('nav.menus')}
          </NavItem>
          <NavItem to="/admin/media" icon={Images}>
            {t('nav.media')}
          </NavItem>
          <NavItem to="/admin/messages" icon={Inbox} badge={stats?.unread}>
            {t('nav.messages')}
          </NavItem>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            {t('nav.collections')}
            <Link to="/admin/collections" className="rounded p-0.5 hover:bg-white/10 hover:text-zinc-200" title={t('nav.manageCollections')}>
              <Database className="size-3.5" />
            </Link>
          </div>
          <div className="space-y-0.5">
            {collections.map((c) => (
              <NavItem key={c.id} to={`/admin/collections/${c.id}`} icon={(p) => <Icon name={c.options?.icon || 'box'} {...p} />} badge={null}>
                {tr(c.name)}
              </NavItem>
            ))}
          </div>
        </div>
        {isAdmin && (
          <div>
            <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{t('nav.system')}</div>
            <div className="space-y-0.5">
              <NavItem to="/admin/settings" icon={Settings}>
                {t('nav.settings')}
              </NavItem>
              <NavItem to="/admin/users" icon={Users}>
                {t('nav.users')}
              </NavItem>
            </div>
          </div>
        )}
      </nav>
      <a href="/" target="_blank" rel="noreferrer" className="m-3 flex items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-zinc-300 transition hover:bg-white/5">
        <ExternalLink className="size-4" /> {t('nav.viewSite')}
      </a>
    </div>
  );
}

export default function AdminLayout() {
  const { t, lang } = useI18n();
  const { user, logout } = useAuth();
  const { setLang } = useAdminLang();
  const [mobile, setMobile] = useState(false);
  const [menu, setMenu] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setMenu(false), [pathname]);

  return (
    <div className="flex min-h-svh">
      <aside className="sticky top-0 hidden h-svh w-64 shrink-0 lg:block">
        <Sidebar />
      </aside>
      {mobile && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobile(false)} />
          <aside className="absolute inset-y-0 start-0 w-72">
            <Sidebar onNavigate={() => setMobile(false)} />
          </aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-zinc-200 bg-white/90 px-4 backdrop-blur md:px-8">
          <button className="rounded-lg p-2 hover:bg-zinc-100 lg:hidden" onClick={() => setMobile(true)}>
            {mobile ? <X className="size-5" /> : <MenuIcon className="size-5" />}
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-2">
            <button
              onClick={() => setLang(LANGS.find((l) => l !== lang))}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100"
              title={t('nav.adminLanguage')}
            >
              <Languages className="size-4" /> {LANG_META[LANGS.find((l) => l !== lang)].label}
            </button>
            <div className="relative">
              <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-2 rounded-lg py-1.5 pe-2 ps-1.5 hover:bg-zinc-100">
                <span className="grid size-8 place-items-center rounded-full bg-zinc-900 text-sm font-bold text-white">{(user?.name || user?.email || '?').charAt(0).toUpperCase()}</span>
                <span className="hidden text-start text-sm leading-tight sm:block">
                  <span className="block font-medium">{user?.name}</span>
                  <span className="block text-xs text-zinc-500">{t(`role.${user?.role}`)}</span>
                </span>
                <ChevronDown className="size-4 text-zinc-400" />
              </button>
              {menu && (
                <div className="absolute end-0 top-full mt-2 w-52 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xl">
                  <Link to="/admin/profile" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-zinc-50">
                    <UserCog className="size-4" /> {t('nav.profile')}
                  </Link>
                  <button onClick={logout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50">
                    <LogOut className="size-4" /> {t('nav.logout')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
