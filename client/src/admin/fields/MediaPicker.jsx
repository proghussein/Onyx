import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Upload, Search, Check, Link as LinkIcon, FileVideo, FileText, ImageIcon } from 'lucide-react';
import { get, uploadFiles, errMsg } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { Button, Input, Modal, Tabs, Spinner, Empty, cx } from '../ui.jsx';

export function useMedia(params = {}) {
  return useQuery({ queryKey: ['admin', 'media', params], queryFn: () => get('/admin/media', params) });
}

export function MediaThumb({ item, className }) {
  if (item.mime?.startsWith('image/')) return <img src={item.url} alt="" loading="lazy" className={cx('size-full object-cover', className)} />;
  const I = item.mime?.startsWith('video/') ? FileVideo : FileText;
  return (
    <div className="grid size-full place-items-center bg-zinc-100 text-zinc-400">
      <I className="size-8" />
    </div>
  );
}

export function useUploader() {
  const qc = useQueryClient();
  const { t } = useI18n();
  const [progress, setProgress] = useState(null);
  const upload = async (files) => {
    if (!files?.length) return [];
    setProgress(0);
    try {
      const created = await uploadFiles(files, setProgress);
      qc.invalidateQueries({ queryKey: ['admin', 'media'] });
      toast.success(t('media.uploaded', { n: created.length }));
      return created;
    } catch (e) {
      toast.error(errMsg(e));
      return [];
    } finally {
      setProgress(null);
    }
  };
  return { upload, progress, uploading: progress !== null };
}

/** Modal to choose one or many files from the media library, upload new ones, or paste a URL. */
export default function MediaPicker({ open, onClose, onSelect, multiple = false, type = 'image' }) {
  const { t } = useI18n();
  const [tab, setTab] = useState('library');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState([]);
  const [url, setUrl] = useState('');
  const fileRef = useRef(null);
  const { data = [], isLoading } = useMedia({ type });
  const { upload, uploading, progress } = useUploader();
  const items = data.filter((m) => !q || `${m.original_name}`.toLowerCase().includes(q.toLowerCase()));

  const toggle = (u) => setSelected((s) => (multiple ? (s.includes(u) ? s.filter((x) => x !== u) : [...s, u]) : [u]));
  const done = (urls) => {
    onSelect(multiple ? urls : urls[0]);
    setSelected([]);
    onClose();
  };
  const onFiles = async (files) => {
    const created = await upload(files);
    if (created.length) {
      if (!multiple) done([created[0].url]);
      else setSelected((s) => [...s, ...created.map((c) => c.url)]);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('media.choose')}
      size="xl"
      bodyClass="p-0"
      footer={
        tab === 'library' && (
          <>
            <span className="me-auto text-sm text-zinc-500">{selected.length ? t('media.selected', { n: selected.length }) : ''}</span>
            <Button variant="secondary" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button disabled={!selected.length} onClick={() => done(selected)} icon={Check}>
              {t('media.useSelected')}
            </Button>
          </>
        )
      }
    >
      <div className="sticky top-0 z-10 bg-white px-6 pt-3">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { key: 'library', label: t('media.library'), icon: ImageIcon },
            { key: 'url', label: t('media.fromUrl'), icon: LinkIcon },
          ]}
        />
      </div>
      {tab === 'url' ? (
        <div className="space-y-3 p-6">
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." dir="ltr" />
          <Button disabled={!url} onClick={() => done([url])}>
            {t('media.useUrl')}
          </Button>
        </div>
      ) : (
        <div
          className="p-6"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            onFiles(e.dataTransfer.files);
          }}
        >
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <div className="relative min-w-60 flex-1">
              <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('common.search')} className="ps-9" />
            </div>
            <input ref={fileRef} type="file" multiple={multiple} accept={type === 'image' ? 'image/*' : undefined} className="hidden" onChange={(e) => onFiles(e.target.files)} />
            <Button icon={Upload} loading={uploading} onClick={() => fileRef.current?.click()}>
              {uploading ? `${progress}%` : t('media.upload')}
            </Button>
          </div>
          {isLoading ? (
            <div className="grid h-60 place-items-center">
              <Spinner />
            </div>
          ) : !items.length ? (
            <Empty icon={ImageIcon} title={t('media.empty')} text={t('media.dropHint')} />
          ) : (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
              {items.map((m) => {
                const on = selected.includes(m.url);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggle(m.url)}
                    onDoubleClick={() => done([m.url])}
                    className={cx('group relative aspect-square overflow-hidden rounded-lg ring-2 transition', on ? 'ring-blue-500' : 'ring-transparent hover:ring-zinc-300')}
                    title={m.original_name}
                  >
                    <MediaThumb item={m} />
                    {on && (
                      <span className="absolute end-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-blue-500 text-white">
                        <Check className="size-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
          <p className="mt-4 text-center text-xs text-zinc-400">{t('media.dropHint')}</p>
        </div>
      )}
    </Modal>
  );
}
