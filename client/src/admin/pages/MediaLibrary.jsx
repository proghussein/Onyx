import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Images, Upload, Search, Trash2, Copy, X } from 'lucide-react';
import { put, del, errMsg } from '../../lib/api.js';
import { useI18n, LANGS } from '../../lib/i18n.jsx';
import { Button, Card, Input, PageHeader, Loading, Empty, FormRow, useConfirm, cx } from '../ui.jsx';
import { useMedia, useUploader, MediaThumb } from '../fields/MediaPicker.jsx';

const size = (b) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);

export default function MediaLibrary() {
  const { t, fmtDate } = useI18n();
  const qc = useQueryClient();
  const confirm = useConfirm();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(null);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef(null);
  const { data = [], isLoading } = useMedia();
  const { upload, uploading, progress } = useUploader();
  const items = data.filter((m) => !q || `${m.original_name}`.toLowerCase().includes(q.toLowerCase()));
  const current = data.find((m) => m.id === sel);

  const remove = async (m) => {
    if (!(await confirm({ title: t('media.deleteTitle'), text: t('media.deleteText') }))) return;
    await del(`/admin/media/${m.id}`);
    qc.invalidateQueries({ queryKey: ['admin', 'media'] });
    setSel(null);
    toast.success(t('common.deleted'));
  };
  const saveAlt = async (m, alt) => {
    try {
      await put(`/admin/media/${m.id}`, { alt });
      qc.invalidateQueries({ queryKey: ['admin', 'media'] });
      toast.success(t('common.saved'));
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        upload(e.dataTransfer.files);
      }}
    >
      <PageHeader
        icon={Images}
        title={t('nav.media')}
        subtitle={t('media.sub', { n: data.length })}
        actions={
          <>
            <input ref={fileRef} type="file" multiple className="hidden" onChange={(e) => upload(e.target.files)} accept="image/*,video/mp4,video/webm,application/pdf" />
            <Button icon={Upload} loading={uploading} onClick={() => fileRef.current?.click()}>
              {uploading ? `${progress}%` : t('media.upload')}
            </Button>
          </>
        }
      />
      <div className="relative mb-5 max-w-sm">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('common.search')} className="ps-9" />
      </div>
      <div className={cx('grid gap-6', current && 'lg:grid-cols-[1fr_320px]')}>
        <div className={cx('rounded-xl transition', drag && 'ring-4 ring-blue-300 ring-offset-4')}>
          {isLoading ? (
            <Loading />
          ) : !items.length ? (
            <Empty icon={Images} title={t('media.empty')} text={t('media.dropHint')} />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-6">
              {items.map((m) => (
                <button key={m.id} onClick={() => setSel(m.id)} className={cx('group overflow-hidden rounded-xl border bg-white text-start transition', sel === m.id ? 'border-blue-500 ring-2 ring-blue-500/30' : 'border-zinc-200 hover:border-zinc-300')}>
                  <div className="aspect-square overflow-hidden bg-zinc-100">
                    <MediaThumb item={m} className="transition duration-500 group-hover:scale-105" />
                  </div>
                  <div className="truncate px-2.5 py-2 text-xs text-zinc-600">{m.original_name}</div>
                </button>
              ))}
            </div>
          )}
        </div>
        {current && <Details key={current.id} m={current} onClose={() => setSel(null)} onDelete={remove} onSaveAlt={saveAlt} fmtDate={fmtDate} />}
      </div>
    </div>
  );
}

function Details({ m, onClose, onDelete, onSaveAlt, fmtDate }) {
  const { t } = useI18n();
  const [alt, setAlt] = useState(m.alt || {});
  const abs = `${window.location.origin}${m.url}`;
  return (
    <Card className="sticky top-20 h-fit overflow-hidden">
      <div className="relative aspect-video bg-zinc-100">
        <MediaThumb item={m} className="object-contain" />
        <Button size="icon-sm" variant="secondary" icon={X} onClick={onClose} className="absolute end-2 top-2" />
      </div>
      <div className="space-y-4 p-5">
        <div>
          <div className="break-all text-sm font-semibold">{m.original_name}</div>
          <div className="mt-1 text-xs text-zinc-400">
            {m.mime} · {size(m.size)} · {fmtDate(m.created_at)}
          </div>
        </div>
        <div className="flex gap-2">
          <Input readOnly value={m.url} dir="ltr" className="h-8 text-xs" />
          <Button
            size="sm"
            variant="secondary"
            icon={Copy}
            onClick={() => {
              navigator.clipboard?.writeText(abs);
              toast.success(t('media.copied'));
            }}
          />
        </div>
        {LANGS.map((l) => (
          <FormRow key={l} label={`${t('media.alt')} (${l.toUpperCase()})`}>
            <Input dir={l === 'ar' ? 'rtl' : 'ltr'} value={alt[l] || ''} onChange={(e) => setAlt({ ...alt, [l]: e.target.value })} />
          </FormRow>
        ))}
        <div className="flex gap-2">
          <Button size="sm" onClick={() => onSaveAlt(m, alt)}>
            {t('common.save')}
          </Button>
          <Button size="sm" variant="danger-ghost" icon={Trash2} onClick={() => onDelete(m)} className="ms-auto">
            {t('common.delete')}
          </Button>
        </div>
      </div>
    </Card>
  );
}
