import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FileText, Boxes, Images, Inbox, Plus, Upload, Paintbrush, Settings, ArrowUpRight, Puzzle } from 'lucide-react';
import { get } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { useAuth } from '../auth.jsx';
import { Card, StatusBadge, Loading, Badge } from '../ui.jsx';

function Stat({ icon: I, label, value, to, sub, color }) {
  return (
    <Link to={to} className="group">
      <Card className="p-5 transition group-hover:-translate-y-0.5 group-hover:shadow-md">
        <div className="flex items-start justify-between">
          <span className={`grid size-10 place-items-center rounded-lg ${color}`}>
            <I className="size-5" />
          </span>
          <ArrowUpRight className="size-4 text-zinc-300 transition group-hover:text-zinc-600 rtl:-scale-x-100" />
        </div>
        <div className="mt-4 text-3xl font-bold tracking-tight">{value ?? '—'}</div>
        <div className="mt-1 text-sm text-zinc-500">{label}</div>
        {sub && <div className="mt-2 text-xs text-zinc-400">{sub}</div>}
      </Card>
    </Link>
  );
}

export default function Dashboard() {
  const { t, tr, fmtDate } = useI18n();
  const { user, isAdmin } = useAuth();
  const { data: s, isLoading } = useQuery({ queryKey: ['admin', 'stats'], queryFn: () => get('/admin/stats') });
  const { data: pages = [] } = useQuery({ queryKey: ['admin', 'pages'], queryFn: () => get('/admin/pages') });
  const home = pages.find((p) => p.is_home);
  if (isLoading) return <Loading />;

  const actions = [
    { to: '/admin/pages?new=1', icon: Plus, label: t('dash.newPage') },
    home && { to: `/admin/builder/page/${home.id}`, icon: Paintbrush, label: t('dash.editHome') },
    { to: '/admin/media', icon: Upload, label: t('dash.uploadMedia') },
    { to: '/admin/globals', icon: Puzzle, label: t('nav.globals') },
    isAdmin && { to: '/admin/settings', icon: Settings, label: t('nav.settings') },
  ].filter(Boolean);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight">{t('dash.hello', { name: user?.name || '' })}</h1>
        <p className="mt-1 text-sm text-zinc-500">{t('dash.sub')}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={FileText} label={t('nav.pages')} value={s.pages} sub={t('dash.published', { n: s.published })} to="/admin/pages" color="bg-blue-50 text-blue-600" />
        <Stat icon={Boxes} label={t('dash.entries')} value={s.entries} sub={t('dash.inCollections', { n: s.collections })} to="/admin/collections" color="bg-amber-50 text-amber-700" />
        <Stat icon={Images} label={t('nav.media')} value={s.media} to="/admin/media" color="bg-violet-50 text-violet-600" />
        <Stat icon={Inbox} label={t('nav.messages')} value={s.messages} sub={s.unread ? t('dash.unread', { n: s.unread }) : null} to="/admin/messages" color="bg-emerald-50 text-emerald-600" />
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {actions.map((a) => (
          <Link key={a.to} to={a.to} className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium shadow-sm transition hover:border-zinc-300 hover:bg-zinc-50">
            <a.icon className="size-4 text-zinc-500" /> {a.label}
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
            <h2 className="font-semibold">{t('dash.recentPages')}</h2>
            <Link to="/admin/pages" className="text-sm text-zinc-500 hover:text-zinc-900">
              {t('common.viewAll')}
            </Link>
          </div>
          <ul className="divide-y divide-zinc-100">
            {s.recentPages.map((p) => (
              <li key={p.id}>
                <Link to={`/admin/builder/page/${p.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-zinc-50">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{tr(p.title)}</div>
                    <div className="text-xs text-zinc-400">{fmtDate(p.updated_at, { dateStyle: 'medium', timeStyle: 'short' })}</div>
                  </div>
                  <StatusBadge status={p.status} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
            <h2 className="font-semibold">{t('dash.recentMessages')}</h2>
            <Link to="/admin/messages" className="text-sm text-zinc-500 hover:text-zinc-900">
              {t('common.viewAll')}
            </Link>
          </div>
          {s.recentMessages.length ? (
            <ul className="divide-y divide-zinc-100">
              {s.recentMessages.map((m) => {
                const vals = Object.values(m.data || {});
                return (
                  <li key={m.id}>
                    <Link to={`/admin/messages?id=${m.id}`} className="flex items-start justify-between gap-3 px-5 py-3 hover:bg-zinc-50">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          {!m.is_read && <span className="size-2 rounded-full bg-blue-500" />}
                          {vals[0] || '—'}
                        </div>
                        <div className="truncate text-xs text-zinc-500">{vals.slice(1).join(' · ')}</div>
                      </div>
                      <Badge>{m.form}</Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="p-5 text-sm text-zinc-500">{t('messages.none')}</p>
          )}
        </Card>
      </div>
    </div>
  );
}
