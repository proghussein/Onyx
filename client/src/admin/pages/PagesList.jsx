import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { FileText, Plus, Paintbrush, Copy, Trash2, ExternalLink, House, Search, Check } from 'lucide-react';
import { get, post, put, del, errMsg } from '../../lib/api.js';
import { useI18n, LANGS } from '../../lib/i18n.jsx';
import { Button, Card, Input, Modal, PageHeader, StatusBadge, Loading, Empty, Badge, useConfirm, cx, FormRow } from '../ui.jsx';
import { PAGE_TEMPLATES, buildTemplate } from '../templates.js';

function NewPageModal({ open, onClose }) {
  const { t, tr } = useI18n();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [title, setTitle] = useState({ ar: '', en: '' });
  const [slug, setSlug] = useState('');
  const [tpl, setTpl] = useState('landing');
  const [busy, setBusy] = useState(false);
  const create = async () => {
    setBusy(true);
    try {
      const page = await post('/admin/pages', { title, slug, blocks: buildTemplate(tpl) });
      qc.invalidateQueries({ queryKey: ['admin'] });
      nav(`/admin/builder/page/${page.id}`);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('pages.new')}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button onClick={create} loading={busy} disabled={!title.ar && !title.en}>
            {t('pages.createAndEdit')}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {LANGS.map((l) => (
          <FormRow key={l} label={`${t('pages.titleField')} (${l.toUpperCase()})`}>
            <Input dir={l === 'ar' ? 'rtl' : 'ltr'} value={title[l]} onChange={(e) => setTitle({ ...title, [l]: e.target.value })} />
          </FormRow>
        ))}
        <FormRow label={t('pages.slug')} hint={t('common.optional')} className="sm:col-span-2">
          <Input dir="ltr" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="our-services" />
        </FormRow>
      </div>
      <div className="mt-6">
        <div className="mb-3 text-[13px] font-medium text-zinc-700">{t('pages.template')}</div>
        <div className="grid gap-3 sm:grid-cols-3">
          {PAGE_TEMPLATES.map((p) => (
            <button key={p.key} onClick={() => setTpl(p.key)} className={cx('relative rounded-xl border p-4 text-start transition', tpl === p.key ? 'border-zinc-900 ring-2 ring-zinc-900/10' : 'border-zinc-200 hover:border-zinc-300')}>
              {tpl === p.key && <Check className="absolute end-3 top-3 size-4" />}
              <div className="text-sm font-semibold">{tr(p.label)}</div>
              <div className="mt-1 text-xs text-zinc-500">{tr(p.description)}</div>
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}

export default function PagesList() {
  const { t, tr, fmtDate, lang } = useI18n();
  const qc = useQueryClient();
  const confirm = useConfirm();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const { data = [], isLoading } = useQuery({ queryKey: ['admin', 'pages'], queryFn: () => get('/admin/pages') });
  useEffect(() => {
    if (params.get('new')) {
      setCreating(true);
      setParams({}, { replace: true });
    }
  }, [params, setParams]);
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin'] });

  const duplicate = async (p) => {
    try {
      const copy = await post(`/admin/pages/${p.id}/duplicate`);
      refresh();
      toast.success(t('common.duplicated'));
      nav(`/admin/builder/page/${copy.id}`);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  const remove = async (p) => {
    if (!(await confirm({ title: t('pages.deleteTitle', { name: tr(p.title) }) }))) return;
    try {
      await del(`/admin/pages/${p.id}`);
      refresh();
      toast.success(t('common.deleted'));
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  const makeHome = async (p) => {
    try {
      await put(`/admin/pages/${p.id}`, { is_home: 1 });
      refresh();
      toast.success(t('pages.homeSet'));
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  const toggleStatus = async (p) => {
    await put(`/admin/pages/${p.id}`, { status: p.status === 'published' ? 'draft' : 'published' });
    refresh();
  };

  const list = data.filter((p) => !q || `${JSON.stringify(p.title)} ${p.slug}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <PageHeader
        icon={FileText}
        title={t('nav.pages')}
        subtitle={t('pages.sub')}
        actions={
          <Button icon={Plus} onClick={() => setCreating(true)}>
            {t('pages.new')}
          </Button>
        }
      />
      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('common.search')} className="ps-9" />
      </div>
      {isLoading ? (
        <Loading />
      ) : !list.length ? (
        <Empty icon={FileText} title={t('pages.none')} action={<Button icon={Plus} onClick={() => setCreating(true)}>{t('pages.new')}</Button>} />
      ) : (
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-zinc-100 bg-zinc-50/70 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-5 py-3 text-start font-semibold">{t('pages.titleField')}</th>
                <th className="hidden px-5 py-3 text-start font-semibold md:table-cell">{t('pages.url')}</th>
                <th className="px-5 py-3 text-start font-semibold">{t('common.status')}</th>
                <th className="hidden px-5 py-3 text-start font-semibold lg:table-cell">{t('common.updated')}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {list.map((p) => (
                <tr key={p.id} className="group hover:bg-zinc-50/60">
                  <td className="px-5 py-3.5">
                    <Link to={`/admin/builder/page/${p.id}`} className="flex items-center gap-2 font-semibold text-zinc-900 hover:underline">
                      {p.is_home ? <House className="size-4 text-amber-600" /> : null}
                      {tr(p.title) || p.slug}
                    </Link>
                    <div className="text-xs text-zinc-400">{LANGS.filter((l) => l !== lang).map((l) => p.title?.[l]).filter(Boolean).join(' · ')}</div>
                  </td>
                  <td className="hidden px-5 py-3.5 font-mono text-xs text-zinc-500 md:table-cell" dir="ltr">
                    /{p.is_home ? '' : p.slug}
                  </td>
                  <td className="px-5 py-3.5">
                    <button onClick={() => toggleStatus(p)} title={t('pages.toggleStatus')}>
                      <StatusBadge status={p.status} />
                    </button>
                    {p.is_home ? (
                      <Badge color="amber" className="ms-1.5">
                        {t('pages.home')}
                      </Badge>
                    ) : null}
                  </td>
                  <td className="hidden px-5 py-3.5 text-zinc-500 lg:table-cell">{fmtDate(p.updated_at, { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  <td className="px-3 py-3.5">
                    <div className="flex items-center justify-end gap-0.5">
                      <Button size="sm" variant="secondary" icon={Paintbrush} onClick={() => nav(`/admin/builder/page/${p.id}`)}>
                        <span className="hidden sm:inline">{t('pages.design')}</span>
                      </Button>
                      <a href={`/${lang}${p.is_home ? '' : `/${p.slug}`}`} target="_blank" rel="noreferrer" className="grid size-8 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100" title={t('builder.viewLive')}>
                        <ExternalLink className="size-4" />
                      </a>
                      {!p.is_home && <Button size="icon-sm" variant="ghost" icon={House} title={t('pages.setHome')} onClick={() => makeHome(p)} />}
                      <Button size="icon-sm" variant="ghost" icon={Copy} title={t('common.duplicate')} onClick={() => duplicate(p)} />
                      {!p.is_home && <Button size="icon-sm" variant="danger-ghost" icon={Trash2} title={t('common.delete')} onClick={() => remove(p)} />}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      <NewPageModal open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}
