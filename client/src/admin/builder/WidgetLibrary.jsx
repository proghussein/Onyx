import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Puzzle } from 'lucide-react';
import { get } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { WIDGET_LIST, WIDGET_CATEGORIES } from '../../widgets/index.js';
import { Modal, Input, cx } from '../ui.jsx';

/** Picker that lists every registered widget (and saved reusable widgets). */
export default function WidgetLibrary({ open, onClose, onPick, allowGlobals = true }) {
  const { tr, t } = useI18n();
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  const { data: globals = [] } = useQuery({ queryKey: ['admin', 'globals'], queryFn: () => get('/admin/globals'), enabled: open && allowGlobals });
  const list = WIDGET_LIST.filter((w) => (cat === 'all' || w.category === cat) && (!q || `${tr(w.label)} ${tr(w.description)} ${w.type}`.toLowerCase().includes(q.toLowerCase())));
  const cats = [...WIDGET_CATEGORIES, ...(allowGlobals ? [{ key: 'saved', label: { ar: 'محفوظة', en: 'Saved' } }] : [])];

  return (
    <Modal open={open} onClose={onClose} title={t('builder.addWidget')} size="xl">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
          <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('builder.searchWidgets')} className="ps-9" />
        </div>
      </div>
      <div className="mb-5 flex flex-wrap gap-1.5">
        {cats.map((c) => (
          <button key={c.key} onClick={() => setCat(c.key)} className={cx('rounded-full px-3.5 py-1.5 text-sm font-medium transition', cat === c.key ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200')}>
            {tr(c.label)}
          </button>
        ))}
      </div>
      {cat === 'saved' ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {globals.map((g) => (
            <button key={g.id} onClick={() => onPick('global', { globalId: String(g.id) })} className="flex items-start gap-3 rounded-xl border border-zinc-200 p-4 text-start transition hover:border-zinc-900 hover:shadow-md">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-violet-50 text-violet-600">
                <Puzzle className="size-5" />
              </span>
              <span>
                <span className="block text-sm font-semibold">{g.name}</span>
                <span className="mt-0.5 block text-xs text-zinc-500">{t('globals.blocks', { n: g.count })}</span>
              </span>
            </button>
          ))}
          {!globals.length && <p className="text-sm text-zinc-500">{t('globals.none')}</p>}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((w) => (
            <button key={w.type} onClick={() => onPick(w.type)} className="group flex items-start gap-3 rounded-xl border border-zinc-200 p-4 text-start transition hover:border-zinc-900 hover:shadow-md">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-700 transition group-hover:bg-zinc-900 group-hover:text-white">
                <w.icon className="size-5" />
              </span>
              <span>
                <span className="block text-sm font-semibold">{tr(w.label)}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-zinc-500">{tr(w.description)}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}
