import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { arrayMove } from '@dnd-kit/sortable';
import { toast } from 'sonner';
import { ArrowLeft, Undo2, Redo2, Monitor, Tablet, Smartphone, Settings2, History, ExternalLink, Save, Send, Layers, PanelRight } from 'lucide-react';
import { get, put, post, errMsg } from '../../lib/api.js';
import { useI18n, tr as trFn } from '../../lib/i18n.jsx';
import { uid, clone } from '../../lib/content.js';
import { WIDGETS } from '../../widgets/index.js';
import { L, f, opt } from '../../widgets/fields.js';
import { SchemaForm } from '../fields/FieldInput.jsx';
import { Button, LangTabs, Modal, Input, FormRow, StatusBadge, Loading, cx } from '../ui.jsx';
import WidgetLibrary from './WidgetLibrary.jsx';
import PreviewFrame from './PreviewFrame.jsx';
import { BlockListPanel, BlockEditor } from './BlockPanels.jsx';

/* Undo/redo history for the document being edited */
function useHistoryState(initial) {
  const [s, setS] = useState({ past: [], present: initial, future: [] });
  const last = useRef(0);
  const set = useCallback((updater, { coalesce = true } = {}) => {
    const now = Date.now();
    const merge = coalesce && now - last.current < 800;
    last.current = now;
    setS((st) => {
      const next = typeof updater === 'function' ? updater(st.present) : updater;
      if (next === st.present) return st;
      return { past: merge && st.past.length ? st.past : [...st.past.slice(-60), st.present], present: next, future: [] };
    });
  }, []);
  const reset = useCallback((v) => setS({ past: [], present: v, future: [] }), []);
  const undo = useCallback(() => setS((st) => (st.past.length ? { past: st.past.slice(0, -1), present: st.past.at(-1), future: [st.present, ...st.future] } : st)), []);
  const redo = useCallback(() => setS((st) => (st.future.length ? { past: [...st.past, st.present], present: st.future[0], future: st.future.slice(1) } : st)), []);
  return { doc: s.present, set, reset, undo, redo, canUndo: s.past.length > 0, canRedo: s.future.length > 0 };
}

const PAGE_FIELDS = [
  f.text('title', L('عنوان الصفحة', 'Page title')),
  f.plain('slug', L('الرابط (slug)', 'URL slug'), { help: L('يظهر في الرابط: /ar/slug', 'Shown in the URL: /en/slug') }),
];
const SEO_FIELDS = [
  f.text('title', L('عنوان SEO', 'SEO title')),
  f.textarea('description', L('وصف SEO', 'SEO description'), { rows: 2 }),
  f.image('image', L('صورة المشاركة (OG)', 'Share image (OG)')),
];
const OPTION_FIELDS = [
  f.select('headerStyle', L('شكل الهيدر', 'Header style'), [opt('auto', 'تلقائي (شفاف فوق الواجهة)', 'Auto (transparent over hero)'), opt('solid', 'ثابت', 'Solid'), opt('transparent', 'شفاف', 'Transparent')]),
  f.bool('hideHeader', L('إخفاء الهيدر', 'Hide header')),
  f.bool('hideFooter', L('إخفاء الفوتر', 'Hide footer')),
];

export default function PageBuilder() {
  const { kind, id } = useParams();
  const isGlobal = kind === 'global';
  const endpoint = isGlobal ? `/admin/globals/${id}` : `/admin/pages/${id}`;
  const { t, lang: uiLang } = useI18n();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data, isLoading, isError } = useQuery({ queryKey: ['admin', kind, id], queryFn: () => get(endpoint), refetchOnMount: 'always', staleTime: 0 });

  const { doc, set, reset, undo, redo, canUndo, canRedo } = useHistoryState(null);
  const [saved, setSaved] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [contentLang, setContentLang] = useState(uiLang);
  const [device, setDevice] = useState('desktop');
  const [modal, setModal] = useState(null); // library | settings | revisions | saveGlobal
  const [insertAt, setInsertAt] = useState(null);
  const [scrollTo, setScrollTo] = useState(null);
  const [saving, setSaving] = useState(false);
  const [panel, setPanel] = useState('both');

  useEffect(() => {
    if (data) {
      const d = clone(data);
      reset(d);
      setSaved(JSON.stringify(d));
    }
  }, [data, reset]);

  const dirty = useMemo(() => doc && saved !== JSON.stringify(doc), [doc, saved]);
  useEffect(() => {
    const onBefore = (e) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBefore);
    return () => window.removeEventListener('beforeunload', onBefore);
  }, [dirty]);

  const blocks = doc?.blocks || [];
  const selected = blocks.find((b) => b.id === selectedId);
  const setBlocks = (fn, opts) => set((d) => ({ ...d, blocks: fn(d.blocks || []) }), opts);

  const select = useCallback((bid, scroll = false) => {
    setSelectedId(bid);
    if (scroll) setScrollTo({ id: bid, k: Date.now() });
  }, []);

  const addBlock = (type, props) => {
    const def = WIDGETS[type];
    const b = { id: uid(), type, props: props || (def.defaults ? def.defaults() : {}), style: {} };
    setBlocks(
      (list) => {
        const at = insertAt ?? (selectedId ? list.findIndex((x) => x.id === selectedId) + 1 : list.length);
        const a = [...list];
        a.splice(at < 0 ? a.length : at, 0, b);
        return a;
      },
      { coalesce: false },
    );
    setModal(null);
    setInsertAt(null);
    select(b.id, true);
  };
  const updateBlock = (nb) => setBlocks((list) => list.map((b) => (b.id === nb.id ? nb : b)));
  const removeBlock = (bid) => {
    setBlocks((list) => list.filter((b) => b.id !== bid), { coalesce: false });
    if (selectedId === bid) setSelectedId(null);
  };
  const duplicateBlock = (bid) => {
    const nb = { ...clone(blocks.find((b) => b.id === bid)), id: uid() };
    setBlocks((list) => {
      const i = list.findIndex((b) => b.id === bid);
      return [...list.slice(0, i + 1), nb, ...list.slice(i + 1)];
    }, { coalesce: false });
    select(nb.id, true);
  };
  const toggleBlock = (bid) => setBlocks((list) => list.map((b) => (b.id === bid ? { ...b, hidden: !b.hidden } : b)), { coalesce: false });
  const reorder = (from, to) => setBlocks((list) => arrayMove(list, from, to), { coalesce: false });

  const save = async (status) => {
    if (!doc) return;
    setSaving(true);
    try {
      const body = isGlobal ? { name: doc.name, blocks: doc.blocks } : { ...doc, ...(status ? { status } : {}) };
      const res = await put(endpoint, body);
      const d = clone(res);
      reset(d);
      setSaved(JSON.stringify(d));
      qc.invalidateQueries({ queryKey: ['admin'] });
      qc.invalidateQueries({ queryKey: ['global'] });
      qc.invalidateQueries({ queryKey: ['page'] });
      qc.invalidateQueries({ queryKey: ['bootstrap'] });
      toast.success(status === 'published' ? t('builder.published') : t('common.saved'));
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        save();
      }
      const inField = /input|textarea|select/i.test(e.target.tagName) || e.target.isContentEditable;
      if (inField) return;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      }
      if (mod && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        e.preventDefault();
        redo();
      }
      if (e.key === 'Escape') setSelectedId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (isError) return <div className="p-10 text-center text-red-600">{t('common.notFound')}</div>;
  if (isLoading || !doc) return <Loading />;

  const back = () => navigate(isGlobal ? '/admin/globals' : '/admin/pages');
  const liveUrl = isGlobal ? null : `/${contentLang}${doc.is_home ? '' : `/${doc.slug}`}`;
  const title = isGlobal ? doc.name : trFn(doc.title, uiLang) || doc.slug;

  return (
    <div className="flex h-svh flex-col bg-zinc-100">
      {/* Top bar */}
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-zinc-200 bg-white px-3">
        <Button variant="ghost" size="icon" icon={ArrowLeft} onClick={back} className="rtl:[&>svg]:-scale-x-100" />
        <div className="me-2 min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold">{title}</span>
            {!isGlobal && <StatusBadge status={doc.status} />}
            {dirty && <span className="size-2 rounded-full bg-amber-500" title={t('builder.unsaved')} />}
          </div>
          <div className="truncate text-xs text-zinc-400" dir="ltr">
            {isGlobal ? t('globals.title') : liveUrl}
          </div>
        </div>
        <div className="mx-auto hidden items-center gap-3 md:flex">
          <LangTabs value={contentLang} onChange={setContentLang} />
          <div className="flex rounded-lg bg-zinc-100 p-0.5">
            {[
              ['desktop', Monitor],
              ['tablet', Tablet],
              ['mobile', Smartphone],
            ].map(([k, I]) => (
              <button key={k} onClick={() => setDevice(k)} className={cx('rounded-md p-1.5 transition', device === k ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-800')} title={t(`builder.${k}`)}>
                <I className="size-4" />
              </button>
            ))}
          </div>
          <div className="flex">
            <Button variant="ghost" size="icon" icon={Undo2} onClick={undo} disabled={!canUndo} title={t('builder.undo')} />
            <Button variant="ghost" size="icon" icon={Redo2} onClick={redo} disabled={!canRedo} title={t('builder.redo')} />
          </div>
        </div>
        <div className="ms-auto flex items-center gap-1.5">
          <Button variant="ghost" size="icon" icon={PanelRight} onClick={() => setPanel((p) => (p === 'both' ? 'preview' : 'both'))} title={t('builder.togglePanels')} className="hidden lg:inline-flex" />
          {!isGlobal && <Button variant="ghost" size="icon" icon={History} onClick={() => setModal('revisions')} title={t('builder.history')} />}
          <Button variant="ghost" size="icon" icon={Settings2} onClick={() => setModal('settings')} title={t('builder.pageSettings')} />
          {liveUrl && doc.status === 'published' && (
            <a href={liveUrl} target="_blank" rel="noreferrer" className="grid size-9 place-items-center rounded-lg text-zinc-600 hover:bg-zinc-100" title={t('builder.viewLive')}>
              <ExternalLink className="size-4" />
            </a>
          )}
          <Button variant="secondary" icon={Save} loading={saving} onClick={() => save()} disabled={!dirty && !saving}>
            <span className="hidden sm:inline">{isGlobal ? t('common.save') : t('builder.saveDraft')}</span>
          </Button>
          {!isGlobal && (
            <Button variant="brand" icon={Send} loading={saving} onClick={() => save('published')}>
              <span className="hidden sm:inline">{doc.status === 'published' ? t('builder.update') : t('builder.publish')}</span>
            </Button>
          )}
        </div>
      </header>

      {/* Mobile lang switch */}
      <div className="flex items-center justify-center gap-2 border-b border-zinc-200 bg-white py-2 md:hidden">
        <LangTabs value={contentLang} onChange={setContentLang} />
      </div>

      <div className="flex min-h-0 flex-1">
        {panel === 'both' && (
          <aside className="hidden w-72 shrink-0 border-e border-zinc-200 bg-zinc-50 lg:block">
            <BlockListPanel
              blocks={blocks}
              selectedId={selectedId}
              onSelect={(bid) => select(bid, true)}
              onReorder={reorder}
              onToggle={toggleBlock}
              onDuplicate={duplicateBlock}
              onRemove={removeBlock}
              onAdd={() => setModal('library')}
            />
          </aside>
        )}

        <PreviewFrame page={isGlobal ? { blocks } : doc} lang={contentLang} device={device} selectedId={selectedId} onSelect={(bid) => select(bid)} chromeless={isGlobal} scrollTo={scrollTo} />

        {(panel === 'both' || selected) && (
          <aside className={cx('w-full shrink-0 border-s border-zinc-200 bg-white sm:w-96', selected ? 'fixed inset-0 z-40 sm:static' : 'hidden lg:block')}>
            {selected ? (
              <BlockEditor
                block={selected}
                lang={contentLang}
                onChange={updateBlock}
                onClose={() => setSelectedId(null)}
                onDuplicate={() => duplicateBlock(selected.id)}
                onRemove={() => removeBlock(selected.id)}
                onSaveGlobal={isGlobal ? null : () => setModal('saveGlobal')}
              />
            ) : (
              <div className="grid h-full place-items-center p-8 text-center">
                <div>
                  <Layers className="mx-auto mb-4 size-10 text-zinc-300" strokeWidth={1.4} />
                  <div className="font-semibold text-zinc-700">{t('builder.selectHint')}</div>
                  <p className="mt-1 text-sm text-zinc-400">{t('builder.selectHint2')}</p>
                  <Button className="mt-5" icon={Layers} onClick={() => setModal('library')}>
                    {t('builder.addWidget')}
                  </Button>
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Floating add button on small screens */}
      <button onClick={() => setModal('library')} className="fixed bottom-5 start-5 z-30 rounded-full bg-zinc-900 px-5 py-3 text-sm font-semibold text-white shadow-xl lg:hidden">
        + {t('builder.addWidget')}
      </button>

      <WidgetLibrary open={modal === 'library'} onClose={() => setModal(null)} onPick={addBlock} allowGlobals={!isGlobal} />
      <SettingsModal open={modal === 'settings'} onClose={() => setModal(null)} doc={doc} isGlobal={isGlobal} onChange={(d) => set(d, { coalesce: false })} />
      {!isGlobal && <RevisionsModal open={modal === 'revisions'} onClose={() => setModal(null)} pageId={id} onRestore={(d) => set((cur) => ({ ...cur, ...d }), { coalesce: false })} />}
      <SaveGlobalModal open={modal === 'saveGlobal'} onClose={() => setModal(null)} block={selected} onSaved={(g) => updateBlock({ ...selected, type: 'global', props: { globalId: String(g.id) }, style: {} })} />
    </div>
  );
}

function SettingsModal({ open, onClose, doc, isGlobal, onChange }) {
  const { t } = useI18n();
  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} title={t('builder.pageSettings')} footer={<Button onClick={onClose}>{t('common.done')}</Button>}>
      {isGlobal ? (
        <FormRow label={t('common.name')}>
          <Input value={doc.name || ''} onChange={(e) => onChange({ ...doc, name: e.target.value })} />
        </FormRow>
      ) : (
        <div className="space-y-8">
          <section>
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-zinc-400">{t('builder.general')}</h4>
            <SchemaForm fields={PAGE_FIELDS} value={doc} onChange={onChange} lang="ar" bothLangs />
            <label className="mt-4 flex items-center gap-3 text-sm">
              <input type="checkbox" checked={!!doc.is_home} onChange={(e) => onChange({ ...doc, is_home: e.target.checked ? 1 : 0 })} className="size-4 accent-zinc-900" />
              {t('pages.setHome')}
            </label>
          </section>
          <section>
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-zinc-400">SEO</h4>
            <SchemaForm fields={SEO_FIELDS} value={doc.seo || {}} onChange={(seo) => onChange({ ...doc, seo })} lang="ar" bothLangs />
          </section>
          <section>
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-zinc-400">{t('builder.layout')}</h4>
            <SchemaForm fields={OPTION_FIELDS} value={doc.options || {}} onChange={(options) => onChange({ ...doc, options })} lang="ar" />
          </section>
        </div>
      )}
    </Modal>
  );
}

function RevisionsModal({ open, onClose, pageId, onRestore }) {
  const { t, fmtDate } = useI18n();
  const { data = [], isLoading } = useQuery({ queryKey: ['admin', 'revisions', pageId], queryFn: () => get(`/admin/pages/${pageId}/revisions`), enabled: open });
  const restore = async (rid) => {
    try {
      const r = await get(`/admin/pages/${pageId}/revisions/${rid}`);
      const { title, seo, blocks, options, slug } = r.data;
      onRestore({ title, seo, blocks, options, slug });
      toast.success(t('builder.revisionLoaded'));
      onClose();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  return (
    <Modal open={open} onClose={onClose} title={t('builder.history')} size="sm">
      {isLoading ? (
        <Loading />
      ) : !data.length ? (
        <p className="text-sm text-zinc-500">{t('builder.noRevisions')}</p>
      ) : (
        <ul className="divide-y divide-zinc-100">
          {data.map((r, i) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-3">
              <div>
                <div className="text-sm font-medium">{fmtDate(r.created_at, { dateStyle: 'medium', timeStyle: 'short' })}</div>
                <div className="text-xs text-zinc-400">
                  {r.user_name || '—'} {i === 0 && `· ${t('builder.current')}`}
                </div>
              </div>
              <Button size="sm" variant="secondary" onClick={() => restore(r.id)}>
                {t('builder.restore')}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

function SaveGlobalModal({ open, onClose, block, onSaved }) {
  const { t, tr } = useI18n();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  useEffect(() => {
    if (open && block) setName(tr(WIDGETS[block.type]?.label));
  }, [open, block, tr]);
  if (!open || !block) return null;
  const submit = async () => {
    setBusy(true);
    try {
      const g = await post('/admin/globals', { name, blocks: [{ ...clone(block), id: uid() }] });
      qc.invalidateQueries({ queryKey: ['admin', 'globals'] });
      onSaved(g);
      toast.success(t('globals.created'));
      onClose();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={t('builder.saveAsGlobal')}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button loading={busy} onClick={submit} disabled={!name}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <p className="mb-4 text-sm text-zinc-500">{t('globals.explain')}</p>
      <FormRow label={t('common.name')}>
        <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      </FormRow>
    </Modal>
  );
}
