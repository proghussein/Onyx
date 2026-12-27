import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, LoaderCircle, TriangleAlert } from 'lucide-react';
import { useI18n, LANGS, LANG_META } from '../lib/i18n.jsx';

export const cx = (...c) => c.filter(Boolean).join(' ');

const BTN = {
  primary: 'bg-zinc-900 text-white hover:bg-zinc-800 shadow-sm',
  brand: 'bg-amber-600 text-white hover:bg-amber-700 shadow-sm',
  secondary: 'bg-white text-zinc-800 ring-1 ring-zinc-200 hover:bg-zinc-50 shadow-sm',
  ghost: 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900',
  danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
  'danger-ghost': 'text-red-600 hover:bg-red-50',
};
const SIZE = { sm: 'h-8 px-3 text-xs gap-1.5', md: 'h-10 px-4 text-sm gap-2', lg: 'h-11 px-5 text-sm gap-2', icon: 'size-9 justify-center', 'icon-sm': 'size-7 justify-center' };

export function Button({ variant = 'primary', size = 'md', icon: Icon, loading, className, children, ...p }) {
  return (
    <button
      type="button"
      {...p}
      disabled={p.disabled || loading}
      className={cx('inline-flex shrink-0 items-center rounded-lg font-medium transition disabled:cursor-not-allowed disabled:opacity-50', BTN[variant], SIZE[size], className)}
    >
      {loading ? <LoaderCircle className="size-4 animate-spin" /> : Icon && <Icon className={size.startsWith('icon') ? 'size-4' : 'size-4 -ms-0.5'} />}
      {children}
    </button>
  );
}

const FIELD = 'w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-zinc-400 focus:ring-4 focus:ring-zinc-100 disabled:bg-zinc-50';
export const Input = ({ className, ...p }) => <input {...p} className={cx(FIELD, 'h-10', className)} />;
export const Textarea = ({ className, ...p }) => <textarea {...p} className={cx(FIELD, 'py-2.5 leading-relaxed', className)} />;
export const Select = ({ className, children, ...p }) => (
  <select {...p} className={cx(FIELD, 'h-10 cursor-pointer pe-8', className)}>
    {children}
  </select>
);

export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <label className={cx('inline-flex cursor-pointer select-none items-center gap-3', disabled && 'opacity-50')}>
      <button
        type="button"
        role="switch"
        aria-checked={!!checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cx('relative h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-emerald-500' : 'bg-zinc-300')}
      >
        <span className={cx('absolute top-0.5 size-5 rounded-full bg-white shadow transition-all', checked ? 'start-[22px]' : 'start-0.5')} />
      </button>
      {label && <span className="text-sm text-zinc-700">{label}</span>}
    </label>
  );
}

export function Label({ children, hint, extra }) {
  return (
    <div className="mb-1.5 flex items-center justify-between gap-2">
      <span className="text-[13px] font-medium text-zinc-700">{children}</span>
      {extra}
      {hint && <span className="text-xs text-zinc-400">{hint}</span>}
    </div>
  );
}

export function FormRow({ label, hint, children, className }) {
  return (
    <label className={cx('block', className)}>
      {label && <Label hint={hint}>{label}</Label>}
      {children}
    </label>
  );
}

export const Card = ({ className, children, ...p }) => (
  <div {...p} className={cx('rounded-xl border border-zinc-200 bg-white shadow-sm', className)}>
    {children}
  </div>
);

const BADGE = { green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', zinc: 'bg-zinc-100 text-zinc-600 ring-zinc-500/20', amber: 'bg-amber-50 text-amber-700 ring-amber-600/20', blue: 'bg-blue-50 text-blue-700 ring-blue-600/20', red: 'bg-red-50 text-red-700 ring-red-600/20' };
export const Badge = ({ color = 'zinc', children, className }) => <span className={cx('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset', BADGE[color], className)}>{children}</span>;

export function StatusBadge({ status }) {
  const { t } = useI18n();
  return status === 'published' ? <Badge color="green">{t('status.published')}</Badge> : <Badge color="amber">{t('status.draft')}</Badge>;
}

export function PageHeader({ title, subtitle, actions, icon: Icon }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="flex items-start gap-3">
        {Icon && (
          <span className="mt-0.5 grid size-10 place-items-center rounded-xl bg-zinc-900 text-white">
            <Icon className="size-5" />
          </span>
        )}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-zinc-500">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Empty({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-200 px-6 py-16 text-center">
      {Icon && <Icon className="mb-4 size-10 text-zinc-300" strokeWidth={1.5} />}
      <div className="font-semibold text-zinc-800">{title}</div>
      {text && <p className="mt-1 max-w-sm text-sm text-zinc-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export const Spinner = ({ className }) => <LoaderCircle className={cx('size-6 animate-spin text-zinc-400', className)} />;
export const Loading = () => (
  <div className="grid min-h-60 place-items-center">
    <Spinner />
  </div>
);

export function Modal({ open, onClose, title, children, footer, size = 'md', bodyClass }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  const w = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-4xl', xl: 'max-w-6xl' }[size];
  return createPortal(
    <div className="admin fixed inset-0 z-[200] flex items-start justify-center overflow-y-auto bg-zinc-950/50 p-4 backdrop-blur-[2px] sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={cx('flex max-h-[92vh] w-full flex-col rounded-2xl bg-white shadow-2xl', w)}>
        <div className="flex items-center justify-between gap-4 border-b border-zinc-100 px-6 py-4">
          <h3 className="text-base font-semibold text-zinc-900">{title}</h3>
          <Button variant="ghost" size="icon-sm" icon={X} onClick={onClose} />
        </div>
        <div className={cx('admin-scroll flex-1 overflow-y-auto p-6', bodyClass)}>{children}</div>
        {footer && <div className="flex items-center justify-end gap-2 border-t border-zinc-100 px-6 py-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/* --- Promise-based confirm dialog: const ok = await confirm({ title, text }) --- */
const ConfirmCtx = createContext(() => Promise.resolve(false));
export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null);
  const resolver = useRef(null);
  const { t } = useI18n();
  const confirm = useCallback((opts = {}) => {
    setState(opts);
    return new Promise((res) => (resolver.current = res));
  }, []);
  const close = (v) => {
    resolver.current?.(v);
    setState(null);
  };
  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      <Modal
        open={!!state}
        onClose={() => close(false)}
        title={state?.title || t('common.areYouSure')}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => close(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant={state?.danger === false ? 'primary' : 'danger'} onClick={() => close(true)}>
              {state?.confirmLabel || t('common.confirm')}
            </Button>
          </>
        }
      >
        <div className="flex gap-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-red-50 text-red-600">
            <TriangleAlert className="size-5" />
          </span>
          <p className="text-sm leading-relaxed text-zinc-600">{state?.text || t('common.cannotUndo')}</p>
        </div>
      </Modal>
    </ConfirmCtx.Provider>
  );
}
export const useConfirm = () => useContext(ConfirmCtx);

/** Switch which language's content is being edited. */
export function LangTabs({ value, onChange, className }) {
  return (
    <div className={cx('inline-flex rounded-lg bg-zinc-100 p-0.5', className)}>
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => onChange(l)}
          className={cx('rounded-md px-3 py-1 text-xs font-semibold transition', value === l ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-800')}
        >
          {LANG_META[l].label}
        </button>
      ))}
    </div>
  );
}

export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div className={cx('flex gap-1 overflow-x-auto border-b border-zinc-200', className)}>
      {tabs.map((tb) => (
        <button
          key={tb.key}
          type="button"
          onClick={() => onChange(tb.key)}
          className={cx(
            '-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-sm font-medium transition',
            value === tb.key ? 'border-zinc-900 text-zinc-900' : 'border-transparent text-zinc-500 hover:text-zinc-800',
          )}
        >
          {tb.icon && <tb.icon className="size-4" />}
          {tb.label}
          {tb.badge ? <span className="rounded-full bg-red-500 px-1.5 text-[10px] text-white">{tb.badge}</span> : null}
        </button>
      ))}
    </div>
  );
}
