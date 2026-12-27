import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Database, Plus, Settings2, Trash2, ChevronUp, ChevronDown, Save, ArrowLeft, List } from 'lucide-react';
import { get, post, put, del, errMsg } from '../../lib/api.js';
import { useI18n, LANGS } from '../../lib/i18n.jsx';
import { ICONS, Icon } from '../../widgets/icons.jsx';
import { Button, Card, Input, Select, Toggle, PageHeader, Loading, Empty, FormRow, Badge, Textarea, useConfirm, cx } from '../ui.jsx';
import { useAuth } from '../auth.jsx';

export const FIELD_TYPES = ['text', 'textarea', 'richtext', 'number', 'boolean', 'select', 'image', 'gallery', 'link', 'color', 'date'];

export function CollectionsList() {
  const { t, tr } = useI18n();
  const { isAdmin } = useAuth();
  const { data = [], isLoading } = useQuery({ queryKey: ['admin', 'collections'], queryFn: () => get('/admin/collections') });
  return (
    <div>
      <PageHeader
        icon={Database}
        title={t('collections.title')}
        subtitle={t('collections.sub')}
        actions={
          isAdmin && (
            <Link to="/admin/collections/new/schema">
              <Button icon={Plus}>{t('collections.new')}</Button>
            </Link>
          )
        }
      />
      {isLoading ? (
        <Loading />
      ) : !data.length ? (
        <Empty icon={Database} title={t('collections.none')} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((c) => (
            <Card key={c.id} className="p-5">
              <div className="flex items-start gap-3">
                <span className="grid size-11 place-items-center rounded-xl bg-amber-50 text-amber-700">
                  <Icon name={c.options?.icon || 'box'} className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{tr(c.name)}</div>
                  <div className="font-mono text-xs text-zinc-400" dir="ltr">
                    /{c.slug}
                  </div>
                </div>
                <Badge color="blue">{c.count}</Badge>
              </div>
              <div className="mt-4 flex flex-wrap gap-1">
                {c.fields.slice(0, 6).map((f) => (
                  <Badge key={f.key}>{tr(f.label)}</Badge>
                ))}
                {c.fields.length > 6 && <Badge>+{c.fields.length - 6}</Badge>}
              </div>
              <div className="mt-5 flex gap-2">
                <Link to={`/admin/collections/${c.id}`}>
                  <Button size="sm" icon={List}>
                    {t('collections.entries')}
                  </Button>
                </Link>
                {isAdmin && (
                  <Link to={`/admin/collections/${c.id}/schema`}>
                    <Button size="sm" variant="secondary" icon={Settings2}>
                      {t('collections.fields')}
                    </Button>
                  </Link>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

const emptyField = () => ({ key: '', type: 'text', label: { ar: '', en: '' }, localized: true, required: false, showInSpecs: true, options: [] });

function OptionsEditor({ value = [], onChange }) {
  const { t } = useI18n();
  // one option per line:  value | Arabic | English
  const text = value.map((o) => [o.value, o.label?.ar || '', o.label?.en || ''].join(' | ')).join('\n');
  const [draft, setDraft] = useState(text);
  useEffect(() => setDraft(text), [text]);
  return (
    <div>
      <Textarea
        rows={4}
        dir="ltr"
        className="font-mono text-xs"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() =>
          onChange(
            draft
              .split('\n')
              .map((l) => l.split('|').map((s) => s.trim()))
              .filter((p) => p[0])
              .map(([v, ar, en]) => ({ value: v, label: { ar: ar || v, en: en || v } })),
          )
        }
        placeholder={'marble | رخام | Marble\ngranite | جرانيت | Granite'}
      />
      <p className="mt-1 text-xs text-zinc-400">{t('collections.optionsHint')}</p>
    </div>
  );
}

export function CollectionSchema() {
  const { cid } = useParams();
  const isNew = cid === 'new';
  const { t, tr } = useI18n();
  const nav = useNavigate();
  const qc = useQueryClient();
  const confirm = useConfirm();
  const { data, isLoading } = useQuery({ queryKey: ['admin', 'collection', cid], queryFn: () => get(`/admin/collections/${cid}`), enabled: !isNew });
  const [c, setC] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (isNew) setC({ name: { ar: '', en: '' }, slug: '', fields: [{ ...emptyField(), key: 'summary', type: 'textarea', label: { ar: 'وصف مختصر', en: 'Summary' }, showInSpecs: false }], options: { detailPage: true, icon: 'box' } });
    else if (data) setC(data);
  }, [data, isNew]);
  if (!c || (!isNew && isLoading)) return <Loading />;

  const setField = (i, patch) => setC({ ...c, fields: c.fields.map((f, k) => (k === i ? { ...f, ...patch } : f)) });
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= c.fields.length) return;
    const a = [...c.fields];
    [a[i], a[j]] = [a[j], a[i]];
    setC({ ...c, fields: a });
  };
  const setOpt = (k, v) => setC({ ...c, options: { ...c.options, [k]: v } });

  const save = async () => {
    setBusy(true);
    try {
      const res = isNew ? await post('/admin/collections', c) : await put(`/admin/collections/${cid}`, c);
      qc.invalidateQueries({ queryKey: ['admin'] });
      qc.invalidateQueries({ queryKey: ['bootstrap'] });
      toast.success(t('common.saved'));
      if (isNew) nav(`/admin/collections/${res.id}/schema`, { replace: true });
      else setC(res);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!(await confirm({ title: t('collections.deleteTitle', { name: tr(c.name) }), text: t('collections.deleteText') }))) return;
    await del(`/admin/collections/${cid}`);
    qc.invalidateQueries({ queryKey: ['admin'] });
    nav('/admin/collections');
  };
  const selectFields = c.fields.filter((f) => f.type === 'select');

  return (
    <div>
      <PageHeader
        icon={Database}
        title={isNew ? t('collections.new') : tr(c.name)}
        subtitle={t('collections.schemaSub')}
        actions={
          <>
            <Button variant="ghost" icon={ArrowLeft} onClick={() => nav('/admin/collections')} className="rtl:[&>svg]:-scale-x-100">
              {t('common.back')}
            </Button>
            {!isNew && <Button variant="danger-ghost" icon={Trash2} onClick={remove} />}
            <Button icon={Save} loading={busy} onClick={save}>
              {t('common.save')}
            </Button>
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          {c.fields.map((f, i) => (
            <Card key={i} className="p-4">
              <div className="grid gap-3 sm:grid-cols-12">
                <FormRow label={t('collections.fieldKey')} className="sm:col-span-3">
                  <Input dir="ltr" value={f.key} onChange={(e) => setField(i, { key: e.target.value.replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase() })} placeholder="origin" />
                </FormRow>
                {LANGS.map((l) => (
                  <FormRow key={l} label={`${t('collections.fieldLabel')} (${l.toUpperCase()})`} className="sm:col-span-3">
                    <Input dir={l === 'ar' ? 'rtl' : 'ltr'} value={f.label?.[l] || ''} onChange={(e) => setField(i, { label: { ...f.label, [l]: e.target.value } })} />
                  </FormRow>
                ))}
                <FormRow label={t('collections.fieldType')} className="sm:col-span-3">
                  <Select value={f.type} onChange={(e) => setField(i, { type: e.target.value })}>
                    {FIELD_TYPES.map((ty) => (
                      <option key={ty} value={ty}>
                        {t(`ftype.${ty}`)}
                      </option>
                    ))}
                  </Select>
                </FormRow>
              </div>
              {f.type === 'select' && (
                <div className="mt-3">
                  <OptionsEditor value={f.options} onChange={(options) => setField(i, { options })} />
                </div>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-zinc-100 pt-3">
                {['text', 'textarea', 'richtext'].includes(f.type) && <Toggle checked={f.localized} onChange={(v) => setField(i, { localized: v })} label={t('collections.localized')} />}
                <Toggle checked={f.required} onChange={(v) => setField(i, { required: v })} label={t('collections.required')} />
                {!['richtext', 'gallery', 'image', 'textarea'].includes(f.type) && <Toggle checked={f.showInSpecs !== false} onChange={(v) => setField(i, { showInSpecs: v })} label={t('collections.showInSpecs')} />}
                <div className="ms-auto flex">
                  <Button size="icon-sm" variant="ghost" icon={ChevronUp} onClick={() => move(i, -1)} />
                  <Button size="icon-sm" variant="ghost" icon={ChevronDown} onClick={() => move(i, 1)} />
                  <Button size="icon-sm" variant="danger-ghost" icon={Trash2} onClick={() => setC({ ...c, fields: c.fields.filter((_, k) => k !== i) })} />
                </div>
              </div>
            </Card>
          ))}
          <button onClick={() => setC({ ...c, fields: [...c.fields, emptyField()] })} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-300 py-4 text-sm font-medium text-zinc-500 hover:border-zinc-400 hover:text-zinc-800">
            <Plus className="size-4" /> {t('collections.addField')}
          </button>
        </div>

        <div className="space-y-4">
          <Card className="space-y-4 p-5">
            {LANGS.map((l) => (
              <FormRow key={l} label={`${t('common.name')} (${l.toUpperCase()})`}>
                <Input dir={l === 'ar' ? 'rtl' : 'ltr'} value={c.name?.[l] || ''} onChange={(e) => setC({ ...c, name: { ...c.name, [l]: e.target.value } })} />
              </FormRow>
            ))}
            <FormRow label={t('pages.slug')} hint={t('collections.slugHint')}>
              <Input dir="ltr" value={c.slug} onChange={(e) => setC({ ...c, slug: e.target.value })} placeholder="products" />
            </FormRow>
            <div>
              <div className="mb-1.5 text-[13px] font-medium text-zinc-700">{t('collections.icon')}</div>
              <div className="grid grid-cols-8 gap-1">
                {Object.entries(ICONS)
                  .slice(0, 24)
                  .map(([k, I]) => (
                    <button key={k} onClick={() => setOpt('icon', k)} className={cx('grid aspect-square place-items-center rounded-md', c.options?.icon === k ? 'bg-zinc-900 text-white' : 'hover:bg-zinc-100')}>
                      <I className="size-4" />
                    </button>
                  ))}
              </div>
            </div>
          </Card>
          <Card className="space-y-4 p-5">
            <Toggle checked={c.options?.detailPage !== false} onChange={(v) => setOpt('detailPage', v)} label={t('collections.detailPage')} />
            <FormRow label={t('collections.subtitleField')}>
              <Select value={c.options?.subtitleField || ''} onChange={(e) => setOpt('subtitleField', e.target.value)}>
                <option value="">—</option>
                {c.fields.map((f) => (
                  <option key={f.key} value={f.key}>
                    {tr(f.label) || f.key}
                  </option>
                ))}
              </Select>
            </FormRow>
            <FormRow label={t('collections.filterField')}>
              <Select value={c.options?.filterField || ''} onChange={(e) => setOpt('filterField', e.target.value)}>
                <option value="">—</option>
                {selectFields.map((f) => (
                  <option key={f.key} value={f.key}>
                    {tr(f.label) || f.key}
                  </option>
                ))}
              </Select>
            </FormRow>
            <FormRow label={t('collections.listPage')} hint="/products">
              <Input dir="ltr" value={c.options?.listPage || ''} onChange={(e) => setOpt('listPage', e.target.value)} />
            </FormRow>
          </Card>
        </div>
      </div>
    </div>
  );
}
