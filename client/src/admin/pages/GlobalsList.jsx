import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Puzzle, Plus, Paintbrush, Trash2 } from 'lucide-react';
import { get, post, del, errMsg } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { WIDGETS } from '../../widgets/index.js';
import { Button, Card, Input, Modal, PageHeader, Loading, Empty, Badge, FormRow, useConfirm } from '../ui.jsx';

export default function GlobalsList() {
  const { t, tr, fmtDate } = useI18n();
  const nav = useNavigate();
  const qc = useQueryClient();
  const confirm = useConfirm();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const { data = [], isLoading } = useQuery({ queryKey: ['admin', 'globals'], queryFn: () => get('/admin/globals') });

  const create = async () => {
    try {
      const g = await post('/admin/globals', { name, blocks: [] });
      qc.invalidateQueries({ queryKey: ['admin', 'globals'] });
      nav(`/admin/builder/global/${g.id}`);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  const remove = async (g) => {
    if (!(await confirm({ title: t('globals.deleteTitle', { name: g.name }), text: g.usage ? t('globals.inUse', { n: g.usage }) : undefined }))) return;
    await del(`/admin/globals/${g.id}`);
    qc.invalidateQueries({ queryKey: ['admin', 'globals'] });
    toast.success(t('common.deleted'));
  };

  return (
    <div>
      <PageHeader icon={Puzzle} title={t('globals.title')} subtitle={t('globals.sub')} actions={<Button icon={Plus} onClick={() => setOpen(true)}>{t('globals.new')}</Button>} />
      {isLoading ? (
        <Loading />
      ) : !data.length ? (
        <Empty icon={Puzzle} title={t('globals.none')} text={t('globals.explain')} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((g) => (
            <Card key={g.id} className="flex flex-col p-5">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-violet-50 text-violet-600">
                  <Puzzle className="size-5" />
                </span>
                <div className="min-w-0">
                  <div className="truncate font-semibold">{g.name}</div>
                  <div className="text-xs text-zinc-400">{fmtDate(g.updated_at)}</div>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {g.types.map((ty, i) => (
                  <Badge key={i}>{tr(WIDGETS[ty]?.label) || ty}</Badge>
                ))}
              </div>
              <p className="mt-3 text-xs text-zinc-500">{t('globals.usedOn', { n: g.usage })}</p>
              <div className="mt-auto flex gap-2 pt-5">
                <Button size="sm" icon={Paintbrush} onClick={() => nav(`/admin/builder/global/${g.id}`)}>
                  {t('pages.design')}
                </Button>
                <Button size="sm" variant="danger-ghost" icon={Trash2} onClick={() => remove(g)} className="ms-auto" />
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t('globals.new')}
        size="sm"
        footer={
          <Button onClick={create} disabled={!name}>
            {t('pages.createAndEdit')}
          </Button>
        }
      >
        <FormRow label={t('common.name')}>
          <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </FormRow>
      </Modal>
    </div>
  );
}
