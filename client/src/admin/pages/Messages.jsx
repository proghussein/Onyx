import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Inbox, Trash2, Mail, MailOpen, Download, Reply } from 'lucide-react';
import { get, put, del } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { Button, Card, PageHeader, Loading, Empty, Badge, useConfirm, cx } from '../ui.jsx';

function toCsv(rows) {
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r.data || {})))];
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [['date', 'form', 'page', ...keys].map(esc).join(','), ...rows.map((r) => [r.created_at, r.form, r.page, ...keys.map((k) => r.data?.[k])].map(esc).join(','))];
  return '\uFEFF' + lines.join('\n');
}

export default function Messages() {
  const { t, fmtDate } = useI18n();
  const qc = useQueryClient();
  const confirm = useConfirm();
  const [params] = useSearchParams();
  const [filter, setFilter] = useState('all');
  const [sel, setSel] = useState(Number(params.get('id')) || null);
  const { data = [], isLoading } = useQuery({ queryKey: ['admin', 'messages'], queryFn: () => get('/admin/messages') });
  const list = data.filter((m) => filter === 'all' || (filter === 'unread' ? !m.is_read : m.form === filter));
  const forms = [...new Set(data.map((m) => m.form))];
  const current = data.find((m) => m.id === sel);
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin'] });

  useEffect(() => {
    if (current && !current.is_read) put(`/admin/messages/${current.id}`, { is_read: 1 }).then(refresh);
  }, [current?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const remove = async (m) => {
    if (!(await confirm({ title: t('messages.deleteTitle') }))) return;
    await del(`/admin/messages/${m.id}`);
    setSel(null);
    refresh();
    toast.success(t('common.deleted'));
  };
  const exportCsv = () => {
    const blob = new Blob([toCsv(list)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `messages-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };
  const email = current && Object.entries(current.data || {}).find(([k, v]) => /mail/i.test(k) && /@/.test(v))?.[1];

  return (
    <div>
      <PageHeader icon={Inbox} title={t('nav.messages')} subtitle={t('messages.sub')} actions={<Button variant="secondary" icon={Download} onClick={exportCsv} disabled={!list.length}>{t('messages.export')}</Button>} />
      <div className="mb-4 flex flex-wrap gap-2">
        {['all', 'unread', ...forms].map((k) => (
          <button key={k} onClick={() => setFilter(k)} className={cx('rounded-full px-3.5 py-1.5 text-sm font-medium transition', filter === k ? 'bg-zinc-900 text-white' : 'bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-50')}>
            {k === 'all' ? t('common.all') : k === 'unread' ? t('messages.unread') : k}
          </button>
        ))}
      </div>
      {isLoading ? (
        <Loading />
      ) : !list.length ? (
        <Empty icon={Inbox} title={t('messages.none')} text={t('messages.noneText')} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
          <Card className="h-fit overflow-hidden">
            <ul className="divide-y divide-zinc-100">
              {list.map((m) => {
                const vals = Object.values(m.data || {});
                return (
                  <li key={m.id}>
                    <button onClick={() => setSel(m.id)} className={cx('flex w-full items-start gap-3 px-4 py-3 text-start transition', sel === m.id ? 'bg-zinc-100' : 'hover:bg-zinc-50')}>
                      {m.is_read ? <MailOpen className="mt-0.5 size-4 shrink-0 text-zinc-300" /> : <Mail className="mt-0.5 size-4 shrink-0 text-blue-500" />}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className={cx('truncate text-sm', !m.is_read && 'font-semibold')}>{vals[0] || '—'}</span>
                          <span className="shrink-0 text-[11px] text-zinc-400">{fmtDate(m.created_at)}</span>
                        </div>
                        <div className="truncate text-xs text-zinc-500">{vals.slice(1).join(' · ')}</div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>
          {current ? (
            <Card className="h-fit p-6">
              <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Badge color="blue">{current.form}</Badge>
                  <div className="mt-2 text-sm text-zinc-500">
                    {fmtDate(current.created_at, { dateStyle: 'full', timeStyle: 'short' })} · <span dir="ltr">{current.page}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  {email && (
                    <a href={`mailto:${email}`}>
                      <Button size="sm" variant="secondary" icon={Reply}>
                        {t('messages.reply')}
                      </Button>
                    </a>
                  )}
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={MailOpen}
                    onClick={async () => {
                      await put(`/admin/messages/${current.id}`, { is_read: current.is_read ? 0 : 1 });
                      refresh();
                    }}
                  >
                    {current.is_read ? t('messages.markUnread') : t('messages.markRead')}
                  </Button>
                  <Button size="sm" variant="danger-ghost" icon={Trash2} onClick={() => remove(current)} />
                </div>
              </div>
              <dl className="divide-y divide-zinc-100 rounded-lg border border-zinc-100">
                {Object.entries(current.data || {}).map(([k, v]) => (
                  <div key={k} className="grid gap-1 px-4 py-3 sm:grid-cols-[160px_1fr]">
                    <dt className="text-sm font-medium text-zinc-500">{k}</dt>
                    <dd className="whitespace-pre-wrap text-sm text-zinc-900">{v || '—'}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          ) : (
            <div className="hidden place-items-center rounded-xl border-2 border-dashed border-zinc-200 text-sm text-zinc-400 lg:grid">{t('messages.select')}</div>
          )}
        </div>
      )}
    </div>
  );
}
