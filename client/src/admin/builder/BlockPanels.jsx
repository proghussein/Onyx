import { useState } from 'react';
import { DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Eye, EyeOff, Copy, Trash2, Plus, Puzzle, Palette, PenLine, ChevronUp, ChevronDown, X, Save } from 'lucide-react';
import { useI18n } from '../../lib/i18n.jsx';
import { WIDGETS } from '../../widgets/index.js';
import { STYLE_FIELDS, STYLE_DEFAULTS } from '../../widgets/fields.js';
import { SchemaForm } from '../fields/FieldInput.jsx';
import { Button, Tabs, cx } from '../ui.jsx';

function blockTitle(block, tr) {
  const p = block.props || {};
  const v = p.title || p.slides?.[0]?.title || p.content;
  const s = typeof v === 'object' ? tr(v) : v;
  return s ? String(s).replace(/<[^>]+>/g, ' ').trim().slice(0, 48) : '';
}

function Row({ block, index, total, selected, onSelect, onToggle, onDuplicate, onRemove, onMove }) {
  const { tr } = useI18n();
  const def = WIDGETS[block.type];
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });
  const style = { transform: CSS.Transform.toString(transform), transition };
  const Ico = def?.icon || Puzzle;
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cx(
        'group flex items-center gap-1.5 rounded-lg border bg-white px-1.5 py-1.5 transition',
        selected ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-zinc-200 hover:border-zinc-300',
        isDragging && 'z-10 shadow-xl',
        block.hidden && 'opacity-60',
      )}
    >
      <button {...attributes} {...listeners} className="cursor-grab touch-none rounded p-1 text-zinc-300 hover:bg-zinc-100 hover:text-zinc-500 active:cursor-grabbing" aria-label="Drag">
        <GripVertical className="size-4" />
      </button>
      <button onClick={() => onSelect(block.id)} className="flex min-w-0 flex-1 items-center gap-2.5 text-start">
        <span className={cx('grid size-8 shrink-0 place-items-center rounded-md', selected ? 'bg-blue-500 text-white' : 'bg-zinc-100 text-zinc-600')}>
          <Ico className="size-4" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[13px] font-semibold text-zinc-800">{def ? tr(def.label) : block.type}</span>
          <span className="block truncate text-[11px] text-zinc-400">{blockTitle(block, tr) || '—'}</span>
        </span>
      </button>
      <div className="flex items-center opacity-0 transition group-hover:opacity-100">
        <div className="flex flex-col">
          <button className="rounded p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-30" disabled={index === 0} onClick={() => onMove(index, index - 1)}>
            <ChevronUp className="size-3" />
          </button>
          <button className="rounded p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-30" disabled={index === total - 1} onClick={() => onMove(index, index + 1)}>
            <ChevronDown className="size-3" />
          </button>
        </div>
        <Button size="icon-sm" variant="ghost" icon={block.hidden ? EyeOff : Eye} onClick={() => onToggle(block.id)} />
        <Button size="icon-sm" variant="ghost" icon={Copy} onClick={() => onDuplicate(block.id)} />
        <Button size="icon-sm" variant="danger-ghost" icon={Trash2} onClick={() => onRemove(block.id)} />
      </div>
    </div>
  );
}

export function BlockListPanel({ blocks, selectedId, onSelect, onReorder, onToggle, onDuplicate, onRemove, onAdd, locked }) {
  const { t } = useI18n();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const from = blocks.findIndex((b) => b.id === active.id);
    const to = blocks.findIndex((b) => b.id === over.id);
    onReorder(from, to);
  };
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
        <div>
          <div className="text-sm font-semibold">{t('builder.structure')}</div>
          <div className="text-xs text-zinc-400">{t('builder.blocksCount', { n: blocks.length })}</div>
        </div>
        {!locked && (
          <Button size="sm" icon={Plus} onClick={() => onAdd()}>
            {t('builder.add')}
          </Button>
        )}
      </div>
      <div className="admin-scroll flex-1 space-y-1.5 overflow-y-auto p-3">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
            {blocks.map((b, i) => (
              <Row key={b.id} block={b} index={i} total={blocks.length} selected={b.id === selectedId} onSelect={onSelect} onToggle={onToggle} onDuplicate={onDuplicate} onRemove={onRemove} onMove={onReorder} />
            ))}
          </SortableContext>
        </DndContext>
        {!locked && (
          <button onClick={() => onAdd()} className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-zinc-200 py-4 text-sm font-medium text-zinc-400 transition hover:border-zinc-400 hover:text-zinc-700">
            <Plus className="size-4" /> {t('builder.addWidget')}
          </button>
        )}
      </div>
    </div>
  );
}

export function BlockEditor({ block, lang, onChange, onClose, onDuplicate, onRemove, onSaveGlobal }) {
  const { tr, t } = useI18n();
  const [tab, setTab] = useState('content');
  const def = WIDGETS[block.type];
  if (!def) return <div className="p-6 text-sm text-zinc-500">Unknown widget “{block.type}”.</div>;
  const style = { ...STYLE_DEFAULTS, ...(def.style || {}), ...(block.style || {}) };
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-zinc-200 px-4 py-3">
        <span className="grid size-8 place-items-center rounded-md bg-blue-500 text-white">
          <def.icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{tr(def.label)}</div>
          <div className="truncate text-xs text-zinc-400">{tr(def.description)}</div>
        </div>
        <Button size="icon-sm" variant="ghost" icon={X} onClick={onClose} />
      </div>
      <Tabs
        className="px-3"
        value={tab}
        onChange={setTab}
        tabs={[
          { key: 'content', label: t('builder.content'), icon: PenLine },
          { key: 'style', label: t('builder.style'), icon: Palette },
        ]}
      />
      <div className="admin-scroll flex-1 overflow-y-auto p-4">
        {tab === 'content' ? (
          def.fields.length ? (
            <SchemaForm key={block.id} fields={def.fields} value={block.props} lang={lang} onChange={(props) => onChange({ ...block, props })} />
          ) : (
            <p className="text-sm text-zinc-500">{t('builder.noFields')}</p>
          )
        ) : (
          <SchemaForm key={`${block.id}-style`} fields={STYLE_FIELDS} value={style} lang={lang} onChange={(s) => onChange({ ...block, style: s })} />
        )}
      </div>
      <div className="flex flex-wrap gap-2 border-t border-zinc-200 p-3">
        <Button size="sm" variant="secondary" icon={Copy} onClick={onDuplicate}>
          {t('common.duplicate')}
        </Button>
        {onSaveGlobal && block.type !== 'global' && (
          <Button size="sm" variant="secondary" icon={Save} onClick={onSaveGlobal}>
            {t('builder.saveAsGlobal')}
          </Button>
        )}
        <Button size="sm" variant="danger-ghost" icon={Trash2} onClick={onRemove} className="ms-auto">
          {t('common.delete')}
        </Button>
      </div>
    </div>
  );
}
