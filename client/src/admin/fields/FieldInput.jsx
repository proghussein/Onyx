import { useId, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ImagePlus, X, ChevronDown, ChevronUp, Copy, Trash2, Plus, ArrowLeft, ArrowRight, GripVertical } from 'lucide-react';
import { get } from '../../lib/api.js';
import { useI18n, LANGS, LANG_META, tr as trFn } from '../../lib/i18n.jsx';
import { clone } from '../../lib/content.js';
import { ICONS } from '../../widgets/icons.jsx';
import { Input, Textarea, Select, Toggle, Button, cx } from '../ui.jsx';
import MediaPicker from './MediaPicker.jsx';
import RichText from './RichText.jsx';

/* ------------------------------ Simple inputs ---------------------------- */
function ImageInput({ value, onChange }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-start gap-3">
      <button type="button" onClick={() => setOpen(true)} className="group relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-lg border border-dashed border-zinc-300 bg-zinc-50 hover:border-zinc-400">
        {value ? <img src={value} alt="" className="size-full object-cover" /> : <ImagePlus className="size-6 text-zinc-400" />}
      </button>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
            {value ? t('media.change') : t('media.choose')}
          </Button>
          {value && <Button size="sm" variant="danger-ghost" icon={X} onClick={() => onChange('')} />}
        </div>
        <Input value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="/uploads/... or https://" dir="ltr" className="h-8 text-xs" />
      </div>
      <MediaPicker open={open} onClose={() => setOpen(false)} onSelect={onChange} />
    </div>
  );
}

function GalleryInput({ value = [], onChange }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const move = (i, d) => {
    const a = [...value];
    const j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
    onChange(a);
  };
  return (
    <div>
      <div className="grid grid-cols-4 gap-2">
        {value.map((src, i) => (
          <div key={`${src}-${i}`} className="group relative aspect-square overflow-hidden rounded-lg bg-zinc-100">
            <img src={src} alt="" className="size-full object-cover" />
            <div className="absolute inset-0 flex items-end justify-between bg-black/40 p-1 opacity-0 transition group-hover:opacity-100">
              <button type="button" className="rounded bg-white/90 p-0.5" onClick={() => move(i, -1)}>
                <ArrowRight className="size-3 ltr:rotate-180" />
              </button>
              <button type="button" className="rounded bg-red-500 p-0.5 text-white" onClick={() => onChange(value.filter((_, k) => k !== i))}>
                <X className="size-3" />
              </button>
              <button type="button" className="rounded bg-white/90 p-0.5" onClick={() => move(i, 1)}>
                <ArrowLeft className="size-3 ltr:rotate-180" />
              </button>
            </div>
          </div>
        ))}
        <button type="button" onClick={() => setOpen(true)} className="grid aspect-square place-items-center rounded-lg border border-dashed border-zinc-300 text-zinc-400 hover:border-zinc-400 hover:text-zinc-600">
          <Plus className="size-5" />
        </button>
      </div>
      <p className="mt-1.5 text-xs text-zinc-400">{t('media.count', { n: value.length })}</p>
      <MediaPicker open={open} multiple onClose={() => setOpen(false)} onSelect={(urls) => onChange([...value, ...urls])} />
    </div>
  );
}

function LinkInput({ value, onChange }) {
  const { tr } = useI18n();
  const id = useId();
  const { data: pages = [] } = useQuery({ queryKey: ['admin', 'pages'], queryFn: () => get('/admin/pages') });
  const { data: boot } = useQuery({ queryKey: ['bootstrap'], queryFn: () => get('/public/bootstrap') });
  return (
    <>
      <Input list={id} value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="/contact  •  https://  •  tel:  •  #section" dir="ltr" />
      <datalist id={id}>
        <option value="/">{tr({ ar: 'الرئيسية', en: 'Home' })}</option>
        {pages.filter((p) => !p.is_home).map((p) => (
          <option key={p.id} value={`/${p.slug}`}>
            {tr(p.title)}
          </option>
        ))}
        {(boot?.collections || []).map((c) => (
          <option key={c.id} value={`/${c.slug}`}>
            {tr(c.name)}
          </option>
        ))}
      </datalist>
    </>
  );
}

function IconPicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const Cur = ICONS[value] || ICONS.gem;
  return (
    <div>
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex h-10 w-full items-center gap-3 rounded-lg border border-zinc-200 bg-white px-3 text-sm hover:border-zinc-300">
        <Cur className="size-5 text-amber-700" />
        <span className="flex-1 text-start text-zinc-600">{value || 'gem'}</span>
        <ChevronDown className="size-4 text-zinc-400" />
      </button>
      {open && (
        <div className="mt-2 grid grid-cols-8 gap-1 rounded-lg border border-zinc-200 bg-white p-2 shadow-lg">
          {Object.entries(ICONS).map(([k, I]) => (
            <button
              key={k}
              type="button"
              title={k}
              onClick={() => {
                onChange(k);
                setOpen(false);
              }}
              className={cx('grid aspect-square place-items-center rounded-md hover:bg-zinc-100', value === k && 'bg-zinc-900 text-white hover:bg-zinc-800')}
            >
              <I className="size-4" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ColorInput({ value, onChange }) {
  return (
    <div className="flex gap-2">
      <input type="color" value={value || '#000000'} onChange={(e) => onChange(e.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border border-zinc-200 bg-white p-1" />
      <Input value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="#b08d57" dir="ltr" />
      {value && <Button variant="ghost" size="icon" icon={X} onClick={() => onChange('')} />}
    </div>
  );
}

function CollectionSelect({ value, onChange }) {
  const { tr, t } = useI18n();
  const { data = [] } = useQuery({ queryKey: ['admin', 'collections'], queryFn: () => get('/admin/collections') });
  return (
    <Select value={value || ''} onChange={(e) => onChange(e.target.value)}>
      <option value="">{t('common.choose')}</option>
      {data.map((c) => (
        <option key={c.id} value={c.slug}>
          {tr(c.name)}
        </option>
      ))}
    </Select>
  );
}

function GlobalSelect({ value, onChange }) {
  const { t } = useI18n();
  const { data = [] } = useQuery({ queryKey: ['admin', 'globals'], queryFn: () => get('/admin/globals') });
  return (
    <div className="space-y-2">
      <Select value={value || ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">{t('common.choose')}</option>
        {data.map((g) => (
          <option key={g.id} value={String(g.id)}>
            {g.name}
          </option>
        ))}
      </Select>
      {value && (
        <a href={`/admin/builder/global/${value}`} className="inline-block text-xs font-medium text-blue-600 hover:underline">
          {t('globals.editThis')} ↗
        </a>
      )}
    </div>
  );
}

/* -------------------------------- Repeater ------------------------------- */
function Repeater({ field, value = [], onChange, lang, bothLangs }) {
  const { tr, t } = useI18n();
  const [open, setOpen] = useState(() => (value.length === 1 ? 0 : null));
  const items = Array.isArray(value) ? value : [];
  const set = (i, v) => onChange(items.map((x, k) => (k === i ? v : x)));
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const a = [...items];
    [a[i], a[j]] = [a[j], a[i]];
    onChange(a);
    setOpen(j);
  };
  const add = () => {
    onChange([...items, field.newItem ? field.newItem() : {}]);
    setOpen(items.length);
  };
  const canAdd = !field.max || items.length < field.max;
  return (
    <div className="space-y-2">
      {items.map((item, i) => {
        const raw = item?.[field.itemLabel];
        const label = (typeof raw === 'object' ? trFn(raw, lang) : raw) || `${tr(field.label)} #${i + 1}`;
        const isOpen = open === i;
        return (
          <div key={i} className={cx('rounded-lg border bg-white', isOpen ? 'border-zinc-300 shadow-sm' : 'border-zinc-200')}>
            <div className="flex items-center gap-1 px-2 py-1.5">
              <GripVertical className="size-4 shrink-0 text-zinc-300" />
              <button type="button" onClick={() => setOpen(isOpen ? null : i)} className="min-w-0 flex-1 truncate py-1 text-start text-sm font-medium text-zinc-700">
                {label}
              </button>
              <Button size="icon-sm" variant="ghost" icon={ChevronUp} onClick={() => move(i, -1)} disabled={i === 0} />
              <Button size="icon-sm" variant="ghost" icon={ChevronDown} onClick={() => move(i, 1)} disabled={i === items.length - 1} />
              <Button size="icon-sm" variant="ghost" icon={Copy} onClick={() => onChange([...items.slice(0, i + 1), clone(item), ...items.slice(i + 1)])} disabled={!canAdd} />
              <Button size="icon-sm" variant="danger-ghost" icon={Trash2} onClick={() => onChange(items.filter((_, k) => k !== i))} />
            </div>
            {isOpen && (
              <div className="border-t border-zinc-100 bg-zinc-50/60 p-3">
                <SchemaForm fields={field.fields} value={item || {}} onChange={(v) => set(i, v)} lang={lang} bothLangs={bothLangs} />
              </div>
            )}
          </div>
        );
      })}
      {canAdd && (
        <button type="button" onClick={add} className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-zinc-300 py-2 text-sm font-medium text-zinc-500 transition hover:border-zinc-400 hover:bg-white hover:text-zinc-800">
          <Plus className="size-4" /> {t('common.addItem')}
        </button>
      )}
    </div>
  );
}

/* ------------------------------ Field switch ----------------------------- */
export function FieldInput({ field, value, onChange, lang, bothLangs }) {
  const loc = field.localized;
  const obj = value && typeof value === 'object' && !Array.isArray(value) ? value : typeof value === 'string' && value ? Object.fromEntries(LANGS.map((l) => [l, value])) : {};
  const v = loc ? obj[lang] ?? '' : value;
  const setV = (nv) => onChange(loc ? { ...obj, [lang]: nv } : nv);
  const dir = loc ? LANG_META[lang].dir : 'auto';
  const { tr } = useI18n();

  switch (field.type) {
    case 'text':
      return <Input dir={dir} value={v ?? ''} onChange={(e) => setV(e.target.value)} placeholder={field.placeholder} />;
    case 'textarea':
      return <Textarea dir={dir} rows={field.rows || 3} value={v ?? ''} onChange={(e) => setV(e.target.value)} placeholder={field.placeholder} />;
    case 'richtext':
      return <RichText key={lang} dir={dir} value={v || ''} onChange={setV} />;
    case 'number':
      return <Input type="number" dir="ltr" min={field.min} max={field.max} value={v ?? ''} onChange={(e) => setV(e.target.value === '' ? '' : Number(e.target.value))} />;
    case 'boolean':
      return <Toggle checked={!!v} onChange={setV} />;
    case 'select':
      return (
        <Select value={v ?? ''} onChange={(e) => setV(e.target.value)}>
          {!field.options?.some((o) => o.value === '') && <option value="">—</option>}
          {(field.options || []).map((o) => (
            <option key={o.value} value={o.value}>
              {tr(o.label)}
            </option>
          ))}
        </Select>
      );
    case 'color':
      return <ColorInput value={v} onChange={setV} />;
    case 'date':
      return <Input type="date" value={v || ''} onChange={(e) => setV(e.target.value)} />;
    case 'image':
      return <ImageInput value={v} onChange={setV} />;
    case 'gallery':
      return <GalleryInput value={Array.isArray(v) ? v : []} onChange={setV} />;
    case 'link':
      return <LinkInput value={v} onChange={setV} />;
    case 'icon':
      return <IconPicker value={v} onChange={setV} />;
    case 'code':
      return <Textarea dir="ltr" rows={10} className="font-mono text-xs" value={v || ''} onChange={(e) => setV(e.target.value)} spellCheck={false} />;
    case 'collection':
      return <CollectionSelect value={v} onChange={setV} />;
    case 'global':
      return <GlobalSelect value={v} onChange={setV} />;
    case 'repeater':
      return <Repeater field={field} value={value} onChange={onChange} lang={lang} bothLangs={bothLangs} />;
    default:
      return <Input value={v ?? ''} onChange={(e) => setV(e.target.value)} />;
  }
}

function LangBadge({ lang, missing }) {
  return (
    <span className={cx('rounded px-1.5 py-0.5 text-[10px] font-bold uppercase', missing ? 'bg-amber-100 text-amber-700' : 'bg-zinc-100 text-zinc-500')} title={missing ? 'Missing translation' : undefined}>
      {lang}
    </span>
  );
}

export function Field({ field, value, onChange, lang, bothLangs }) {
  const { tr } = useI18n();
  const label = tr(field.label);
  const showBoth = bothLangs && field.localized && field.type !== 'richtext';
  const obj = value && typeof value === 'object' ? value : {};
  const otherMissing = field.localized && LANGS.some((l) => l !== lang && !obj[l]) && obj[lang];

  if (field.type === 'boolean')
    return (
      <div className="flex items-center justify-between gap-4 py-1">
        <span className="text-[13px] font-medium text-zinc-700">{label}</span>
        <FieldInput field={field} value={value} onChange={onChange} lang={lang} />
      </div>
    );

  return (
    <div>
      <div className="mb-1.5 flex items-center gap-2">
        <span className="text-[13px] font-medium text-zinc-700">
          {label}
          {field.required && <span className="text-red-500"> *</span>}
        </span>
        {field.localized && !showBoth && <LangBadge lang={lang} missing={false} />}
        {otherMissing && !showBoth && <span className="size-1.5 rounded-full bg-amber-500" title="Translation missing in the other language" />}
      </div>
      {showBoth ? (
        <div className="space-y-2">
          {LANGS.map((l) => (
            <div key={l} className="flex items-start gap-2">
              <span className="mt-2.5 w-7 shrink-0">
                <LangBadge lang={l} missing={!obj[l]} />
              </span>
              <div className="flex-1">
                <FieldInput field={field} value={value} onChange={onChange} lang={l} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <FieldInput field={field} value={value} onChange={onChange} lang={lang} bothLangs={bothLangs} />
      )}
      {field.help && <p className="mt-1 text-xs text-zinc-400">{tr(field.help)}</p>}
    </div>
  );
}

/** Renders a list of field definitions as a form bound to `value` (an object). */
export function SchemaForm({ fields, value = {}, onChange, lang, bothLangs, className }) {
  const vals = value || {};
  return (
    <div className={cx('space-y-4', className)}>
      {fields
        .filter((fd) => !fd.show || fd.show(vals))
        .map((fd) => (
          <Field key={fd.key} field={fd} value={vals[fd.key]} lang={lang} bothLangs={bothLangs} onChange={(v) => onChange({ ...vals, [fd.key]: v })} />
        ))}
    </div>
  );
}
