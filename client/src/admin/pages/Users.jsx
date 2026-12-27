import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Users as UsersIcon, Plus, Pencil, Trash2 } from 'lucide-react';
import { get, post, put, del, errMsg } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { useAuth } from '../auth.jsx';
import { Button, Card, Input, Select, Modal, PageHeader, Loading, Badge, FormRow, useConfirm } from '../ui.jsx';

export default function Users() {
  const { t, fmtDate } = useI18n();
  const { user: me } = useAuth();
  const qc = useQueryClient();
  const confirm = useConfirm();
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const { data = [], isLoading } = useQuery({ queryKey: ['admin', 'users'], queryFn: () => get('/admin/users') });

  const save = async () => {
    setBusy(true);
    try {
      if (edit.id) await put(`/admin/users/${edit.id}`, edit);
      else await post('/admin/users', edit);
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      toast.success(t('common.saved'));
      setEdit(null);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  const remove = async (u) => {
    if (!(await confirm({ title: t('users.deleteTitle', { name: u.name || u.email }) }))) return;
    try {
      await del(`/admin/users/${u.id}`);
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <div>
      <PageHeader icon={UsersIcon} title={t('nav.users')} subtitle={t('users.sub')} actions={<Button icon={Plus} onClick={() => setEdit({ name: '', email: '', password: '', role: 'editor' })}>{t('users.new')}</Button>} />
      {isLoading ? (
        <Loading />
      ) : (
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-zinc-100 bg-zinc-50/70 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-5 py-3 text-start font-semibold">{t('common.name')}</th>
                <th className="px-5 py-3 text-start font-semibold">{t('users.role')}</th>
                <th className="hidden px-5 py-3 text-start font-semibold md:table-cell">{t('users.lastLogin')}</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {data.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3">
                    <div className="font-semibold">{u.name || '—'}</div>
                    <div className="text-xs text-zinc-500" dir="ltr">
                      {u.email}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <Badge color={u.role === 'admin' ? 'amber' : 'zinc'}>{t(`role.${u.role}`)}</Badge>
                  </td>
                  <td className="hidden px-5 py-3 text-zinc-500 md:table-cell">{u.last_login ? fmtDate(u.last_login, { dateStyle: 'medium', timeStyle: 'short' }) : '—'}</td>
                  <td className="px-3 py-3">
                    <div className="flex justify-end gap-0.5">
                      <Button size="icon-sm" variant="ghost" icon={Pencil} onClick={() => setEdit({ ...u, password: '' })} />
                      {u.id !== me.id && <Button size="icon-sm" variant="danger-ghost" icon={Trash2} onClick={() => remove(u)} />}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      <div className="mt-4 max-w-2xl rounded-lg bg-zinc-100 p-4 text-xs leading-relaxed text-zinc-600">
        <b>{t('role.admin')}:</b> {t('users.adminDesc')}
        <br />
        <b>{t('role.editor')}:</b> {t('users.editorDesc')}
      </div>
      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? t('users.edit') : t('users.new')}
        size="sm"
        footer={
          <Button loading={busy} onClick={save}>
            {t('common.save')}
          </Button>
        }
      >
        {edit && (
          <div className="space-y-4">
            <FormRow label={t('common.name')}>
              <Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            </FormRow>
            <FormRow label={t('common.email')}>
              <Input type="email" dir="ltr" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} />
            </FormRow>
            <FormRow label={t('common.password')} hint={edit.id ? t('users.keepPassword') : t('users.minChars')}>
              <Input type="password" dir="ltr" value={edit.password} onChange={(e) => setEdit({ ...edit, password: e.target.value })} autoComplete="new-password" />
            </FormRow>
            <FormRow label={t('users.role')}>
              <Select value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value })}>
                <option value="admin">{t('role.admin')}</option>
                <option value="editor">{t('role.editor')}</option>
              </Select>
            </FormRow>
          </div>
        )}
      </Modal>
    </div>
  );
}
