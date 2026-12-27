import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Menu as MenuIcon, Plus, Save, Trash2, ChevronUp, ChevronDown, CornerDownRight, ExternalLink } from 'lucide-react';
import { get, post, put, del, errMsg } from '../../lib/api.js';
import { useI18n, LANGS } from '../../lib/i18n.jsx';
import { uid } from '../../lib/content.js';
import { Button, Card, Input, PageHeader, Loading, Toggle, Modal, FormRow, useConfirm, cx } from '../ui.jsx';
import { FieldInput } from '../fields/FieldInput.jsx';

const newItem = () => ({ id: uid('m_'), label: { ar: '', en: '' }, link: '', newTab: false, children: [] });
const LINK_FIELD = { type: 'link' };

function ItemEditor({ item, onChange, onRemove, onMove, first, last, child, onAddChild }) {
  const { t } = useI18n();
  return (
    <div className={cx('rounded-lg border border-zinc-200 bg-white p-3', child && 'ms-8')}>
      <div className="grid gap-2 md:grid-cols-[1fr_1fr_1.2fr_auto] md:items-center">
        {LANGS.map((l) => (
          <Input key={l} dir={l === 'ar' ? 'rtl' : 'ltr'} placeholder={`${t('menus.label')} (${l.toUpperCase()})`} value={item.label?.[l] || ''} onChange={(e) => onChange({ ...item, label: { ...item.label, [l]: e.target.value } })} />
        ))}
        <FieldInput field={LINK_FIELD} value={item.link} onChange={(link) => onChange({ ...item, link })} lang="en" />
        <div className="flex items-center justify-end gap-0.5">
          <span title={t('menus.newTab')} className="me-1">
            <Toggle checked={item.newTab} onChange={(newTab) => onChange({ ...item, newTab })} />
          </span>
          <Button size="icon-sm" variant="ghost" icon={ChevronUp} disabled={first} onClick={() => onMove(-1)} />
          <Button size="icon-sm" variant="ghost" icon={ChevronDown} disabled={last} onClick={() => onMove(1)} />
          {!child && <Button size="icon-sm" variant="ghost" icon={CornerDownRight} title={t('menus.addChild')} onClick={onAddChild} />}
          <Button size="icon-sm" variant="danger-ghost" icon={Trash2} onClick={onRemove} />
        </div>
      </div>
    </div>
  );
}

const swap = (arr, i, d) => {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const a = [...arr];
  [a[i], a[j]] = [a[j], a[i]];
  return a;
};

export default function Menus() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const confirm = useConfirm();
  const { data: menus = [], isLoading } = useQuery({ queryKey: ['admin', 'menus'], queryFn: () => get('/admin/menus') });
  const [activeId, setActiveId] = useState(null);
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newKey, setNewKey] = useState('');
  const menu = menus.find((m) => m.id === activeId) || menus[0];

  useEffect(() => {
    if (menu) {
      setActiveId(menu.id);
      setItems(menu.items || []);
    }
  }, [menu?.id, menus]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading) return <Loading />;

  const save = async () => {
    setBusy(true);
    try {
      await put(`/admin/menus/${menu.id}`, { items });
      qc.invalidateQueries({ queryKey: ['admin', 'menus'] });
      qc.invalidateQueries({ queryKey: ['bootstrap'] });
      toast.success(t('common.saved'));
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  const create = async () => {
    try {
      const m = await post('/admin/menus', { key: newKey, name: newKey, items: [] });
      await qc.invalidateQueries({ queryKey: ['admin', 'menus'] });
      setActiveId(m.id);
      setCreating(false);
      setNewKey('');
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  const remove = async () => {
    if (!(await confirm({ title: t('menus.deleteTitle') }))) return;
    try {
      await del(`/admin/menus/${menu.id}`);
      qc.invalidateQueries({ queryKey: ['admin', 'menus'] });
      setActiveId(null);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  const setItem = (i, v) => setItems(items.map((x, k) => (k === i ? v : x)));
  const setChild = (i, j, v) => setItem(i, { ...items[i], children: items[i].children.map((c, k) => (k === j ? v : c)) });

  return (
    <div>
      <PageHeader
        icon={MenuIcon}
        title={t('nav.menus')}
        subtitle={t('menus.sub')}
        actions={
          <>
            <Button variant="secondary" icon={Plus} onClick={() => setCreating(true)}>
              {t('menus.new')}
            </Button>
            <Button icon={Save} loading={busy} onClick={save} disabled={!menu}>
              {t('common.save')}
            </Button>
          </>
        }
      />
      <div className="mb-5 flex flex-wrap gap-2">
        {menus.map((m) => (
          <button key={m.id} onClick={() => setActiveId(m.id)} className={cx('rounded-lg px-4 py-2 text-sm font-medium transition', m.id === menu?.id ? 'bg-zinc-900 text-white' : 'bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-50')}>
            {t(`menus.key.${m.key}`) !== `menus.key.${m.key}` ? t(`menus.key.${m.key}`) : m.name || m.key}
          </button>
        ))}
      </div>
      {menu && (
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-sm text-zinc-500">{menu.key === 'footer' ? t('menus.footerHint') : menu.key === 'header' ? t('menus.headerHint') : `key: ${menu.key}`}</p>
            {!['header', 'footer'].includes(menu.key) && <Button size="sm" variant="danger-ghost" icon={Trash2} onClick={remove} />}
          </div>
          <div className="space-y-2">
            {items.map((it, i) => (
              <div key={it.id} className="space-y-2">
                <ItemEditor
                  item={it}
                  first={i === 0}
                  last={i === items.length - 1}
                  onChange={(v) => setItem(i, v)}
                  onRemove={() => setItems(items.filter((_, k) => k !== i))}
                  onMove={(d) => setItems(swap(items, i, d))}
                  onAddChild={() => setItem(i, { ...it, children: [...(it.children || []), newItem()] })}
                />
                {(it.children || []).map((c, j) => (
                  <ItemEditor
                    key={c.id}
                    child
                    item={c}
                    first={j === 0}
                    last={j === it.children.length - 1}
                    onChange={(v) => setChild(i, j, v)}
                    onRemove={() => setItem(i, { ...it, children: it.children.filter((_, k) => k !== j) })}
                    onMove={(d) => setItem(i, { ...it, children: swap(it.children, j, d) })}
                  />
                ))}
              </div>
            ))}
          </div>
          <button onClick={() => setItems([...items, newItem()])} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-zinc-200 py-3 text-sm font-medium text-zinc-500 hover:border-zinc-400 hover:text-zinc-800">
            <Plus className="size-4" /> {t('menus.addItem')}
          </button>
          <a href="/" target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-700">
            <ExternalLink className="size-3.5" /> {t('nav.viewSite')}
          </a>
        </Card>
      )}
      <Modal open={creating} onClose={() => setCreating(false)} title={t('menus.new')} size="sm" footer={<Button onClick={create} disabled={!newKey}>{t('common.create')}</Button>}>
        <FormRow label={t('menus.keyLabel')}>
          <Input dir="ltr" value={newKey} onChange={(e) => setNewKey(e.target.value)} placeholder="sidebar" />
        </FormRow>
      </Modal>
    </div>
  );
}
