import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { toast } from 'sonner';
import { Plus, Pencil, Copy, Trash2, ExternalLink, GripVertical, Settings2, Save, ArrowLeft, Search, Star } from 'lucide-react';
import { get, post, put, del, errMsg } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { fieldDisplay } from '../../lib/content.js';
import { Icon } from '../../widgets/icons.jsx';
import { Button, Card, Input, PageHeader, Loading, Empty, StatusBadge, LangTabs, FormRow, Select, useConfirm } from '../ui.jsx';
import { SchemaForm, FieldInput } from '../fields/FieldInput.jsx';
import { useAuth } from '../auth.jsx';

function EntryRow({ e, col, onDuplicate, onRemove, sortable }) {
  const { tr, lang } = useI18n();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: e.id, disabled: !sortable });
  const sub = col.fields.find((f) => f.key === col.options?.subtitleField);
  return (
    <tr ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`bg-white hover:bg-zinc-50/60 ${isDragging ? 'relative z-10 shadow-lg' : ''}`}>
      <td className="w-8 ps-3">
        {sortable && (
          <button {...attributes} {...listeners} className="cursor-grab touch-none p-1 text-zinc-300 hover:text-zinc-600">
            <GripVertical className="size-4" />
          </button>
        )}
      </td>
      <td className="py-2.5 pe-3">
        <Link to={`/admin/collections/${col.id}/entries/${e.id}`} className="flex items-center gap-3">
          <span className="size-12 shrink-0 overflow-hidden rounded-lg bg-zinc-100">{e.cover && <img src={e.cover} alt="" className="size-full object-cover" />}</span>
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 font-semibold text-zinc-900 hover:underline">
              {tr(e.title) || e.slug}
              {e.data?.featured && <Star className="size-3.5 fill-amber-400 text-amber-400" />}
            </span>
            <span className="block text-xs text-zinc-400">{sub ? fieldDisplay(sub, e.data?.[sub.key], lang) : e.slug}</span>
          </span>
        </Link>
      </td>
      <td className="hidden px-3 font-mono text-xs text-zinc-400 md:table-cell" dir="ltr">
        {e.slug}
      </td>
      <td className="px-3">
        <StatusBadge status={e.status} />
      </td>
      <td className="px-3">
        <div className="flex justify-end gap-0.5">
          <Link to={`/admin/collections/${col.id}/entries/${e.id}`}>
            <Button size="icon-sm" variant="ghost" icon={Pencil} />
          </Link>
          {col.options?.detailPage !== false && (
            <a href={`/${lang}/${col.slug}/${e.slug}`} target="_blank" rel="noreferrer" className="grid size-7 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100">
              <ExternalLink className="size-4" />
            </a>
          )}
          <Button size="icon-sm" variant="ghost" icon={Copy} onClick={() => onDuplicate(e)} />
          <Button size="icon-sm" variant="danger-ghost" icon={Trash2} onClick={() => onRemove(e)} />
        </div>
      </td>
    </tr>
  );
}

export function EntriesList() {
  const { cid } = useParams();
  const { t, tr } = useI18n();
  const { isAdmin } = useAuth();
  const qc = useQueryClient();
  const confirm = useConfirm();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const { data: col } = useQuery({ queryKey: ['admin', 'collection', cid], queryFn: () => get(`/admin/collections/${cid}`) });
  const { data: items = [], isLoading } = useQuery({ queryKey: ['admin', 'entries', cid], queryFn: () => get(`/admin/collections/${cid}/entries`) });
  const [order, setOrder] = useState([]);
  useEffect(() => setOrder(items), [items]);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin'] });

  const list = useMemo(() => order.filter((e) => !q || `${JSON.stringify(e.title)} ${e.slug}`.toLowerCase().includes(q.toLowerCase())), [order, q]);

  if (!col) return <Loading />;
  const onDragEnd = async ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const next = arrayMove(order, order.findIndex((x) => x.id === active.id), order.findIndex((x) => x.id === over.id));
    setOrder(next);
    try {
      await put(`/admin/collections/${cid}/entries/reorder`, { ids: next.map((x) => x.id) });
      refresh();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  const duplicate = async (e) => {
    const copy = await post(`/admin/entries/${e.id}/duplicate`);
    refresh();
    nav(`/admin/collections/${cid}/entries/${copy.id}`);
  };
  const remove = async (e) => {
    if (!(await confirm({ title: t('entries.deleteTitle', { name: tr(e.title) }) }))) return;
    await del(`/admin/entries/${e.id}`);
    refresh();
    toast.success(t('common.deleted'));
  };

  return (
    <div>
      <PageHeader
        icon={(p) => <Icon name={col.options?.icon || 'box'} {...p} />}
        title={tr(col.name)}
        subtitle={t('entries.sub', { n: items.length })}
        actions={
          <>
            {isAdmin && (
              <Link to={`/admin/collections/${cid}/schema`}>
                <Button variant="secondary" icon={Settings2}>
                  {t('collections.fields')}
                </Button>
              </Link>
            )}
            <Link to={`/admin/collections/${cid}/entries/new`}>
              <Button icon={Plus}>{t('entries.new')}</Button>
            </Link>
          </>
        }
      />
      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('common.search')} className="ps-9" />
      </div>
      {isLoading ? (
        <Loading />
      ) : !list.length ? (
        <Empty title={t('entries.none')} action={<Link to={`/admin/collections/${cid}/entries/new`}><Button icon={Plus}>{t('entries.new')}</Button></Link>} />
      ) : (
        <Card className="overflow-hidden">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <table className="w-full text-sm">
              <thead className="border-b border-zinc-100 bg-zinc-50/70 text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th />
                  <th className="py-3 pe-3 text-start font-semibold">{t('entries.item')}</th>
                  <th className="hidden px-3 text-start font-semibold md:table-cell">{t('pages.slug')}</th>
                  <th className="px-3 text-start font-semibold">{t('common.status')}</th>
                  <th />
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                <SortableContext items={list.map((e) => e.id)} strategy={verticalListSortingStrategy}>
                  {list.map((e) => (
                    <EntryRow key={e.id} e={e} col={col} sortable={!q} onDuplicate={duplicate} onRemove={remove} />
                  ))}
                </SortableContext>
              </tbody>
            </table>
          </DndContext>
        </Card>
      )}
      {!q && list.length > 1 && <p className="mt-3 text-xs text-zinc-400">{t('entries.dragHint')}</p>}
    </div>
  );
}

export function EntryEdit() {
  const { cid, eid } = useParams();
  const isNew = eid === 'new';
  const { t, tr, lang: uiLang } = useI18n();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [lang, setLang] = useState(uiLang);
  const { data: col } = useQuery({ queryKey: ['admin', 'collection', cid], queryFn: () => get(`/admin/collections/${cid}`) });
  const { data: entry } = useQuery({ queryKey: ['admin', 'entry', eid], queryFn: () => get(`/admin/entries/${eid}`), enabled: !isNew });
  const [e, setE] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (isNew) setE({ title: { ar: '', en: '' }, slug: '', cover: '', data: {}, status: 'published' });
    else if (entry) setE(entry);
  }, [entry, isNew]);
  if (!col || !e) return <Loading />;

  const save = async () => {
    setBusy(true);
    try {
      const res = isNew ? await post(`/admin/collections/${cid}/entries`, e) : await put(`/admin/entries/${eid}`, e);
      qc.invalidateQueries({ queryKey: ['admin'] });
      qc.invalidateQueries({ queryKey: ['entries'] });
      qc.invalidateQueries({ queryKey: ['entry'] });
      toast.success(t('common.saved'));
      if (isNew) nav(`/admin/collections/${cid}/entries/${res.id}`, { replace: true });
      else setE(res);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };
  const titleField = { key: 'title', type: 'text', localized: true, label: { ar: 'العنوان', en: 'Title' }, required: true };

  return (
    <div>
      <PageHeader
        title={isNew ? t('entries.new') : tr(e.title) || e.slug}
        subtitle={tr(col.name)}
        actions={
          <>
            <Button variant="ghost" icon={ArrowLeft} onClick={() => nav(`/admin/collections/${cid}`)} className="rtl:[&>svg]:-scale-x-100">
              {t('common.back')}
            </Button>
            {!isNew && col.options?.detailPage !== false && (
              <a href={`/${lang}/${col.slug}/${e.slug}`} target="_blank" rel="noreferrer">
                <Button variant="secondary" icon={ExternalLink}>
                  {t('builder.viewLive')}
                </Button>
              </a>
            )}
            <Button icon={Save} loading={busy} onClick={save}>
              {t('common.save')}
            </Button>
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="p-6">
          <div className="mb-6 flex items-center justify-between gap-4 border-b border-zinc-100 pb-4">
            <span className="text-sm font-semibold text-zinc-500">{t('entries.contentIn')}</span>
            <LangTabs value={lang} onChange={setLang} />
          </div>
          <div className="space-y-5">
            <div>
              <div className="mb-1.5 text-[13px] font-medium text-zinc-700">
                {tr(titleField.label)} <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-zinc-500">{lang}</span>
              </div>
              <FieldInput field={titleField} value={e.title} onChange={(v) => setE({ ...e, title: v })} lang={lang} />
            </div>
            <SchemaForm fields={col.fields} value={e.data} onChange={(data) => setE({ ...e, data })} lang={lang} />
          </div>
        </Card>
        <div className="space-y-4">
          <Card className="space-y-4 p-5">
            <FormRow label={t('common.status')}>
              <Select value={e.status} onChange={(ev) => setE({ ...e, status: ev.target.value })}>
                <option value="published">{t('status.published')}</option>
                <option value="draft">{t('status.draft')}</option>
              </Select>
            </FormRow>
            <FormRow label={t('pages.slug')} hint={t('common.optional')}>
              <Input dir="ltr" value={e.slug} onChange={(ev) => setE({ ...e, slug: ev.target.value })} />
            </FormRow>
          </Card>
          <Card className="p-5">
            <div className="mb-2 text-[13px] font-medium text-zinc-700">{t('entries.cover')}</div>
            <FieldInput field={{ type: 'image' }} value={e.cover} onChange={(v) => setE({ ...e, cover: v })} lang={lang} />
          </Card>
        </div>
      </div>
    </div>
  );
}
