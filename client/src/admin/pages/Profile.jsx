import { useState } from 'react';
import { toast } from 'sonner';
import { UserCog, Save } from 'lucide-react';
import { put, errMsg } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { useAuth } from '../auth.jsx';
import { Button, Card, Input, PageHeader, FormRow } from '../ui.jsx';

export default function Profile() {
  const { t } = useI18n();
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user.name, email: user.email, currentPassword: '', newPassword: '' });
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      const d = await put('/auth/me', form);
      setUser(d.user);
      setForm((f) => ({ ...f, currentPassword: '', newPassword: '' }));
      toast.success(t('common.saved'));
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <div>
      <PageHeader icon={UserCog} title={t('nav.profile')} actions={<Button icon={Save} loading={busy} onClick={save}>{t('common.save')}</Button>} />
      <div className="grid max-w-3xl gap-6 md:grid-cols-2">
        <Card className="space-y-4 p-6">
          <FormRow label={t('common.name')}>
            <Input value={form.name} onChange={set('name')} />
          </FormRow>
          <FormRow label={t('common.email')}>
            <Input type="email" dir="ltr" value={form.email} onChange={set('email')} />
          </FormRow>
        </Card>
        <Card className="space-y-4 p-6">
          <h3 className="font-semibold">{t('profile.changePassword')}</h3>
          <FormRow label={t('profile.current')}>
            <Input type="password" dir="ltr" value={form.currentPassword} onChange={set('currentPassword')} autoComplete="current-password" />
          </FormRow>
          <FormRow label={t('profile.new')} hint={t('users.minChars')}>
            <Input type="password" dir="ltr" value={form.newPassword} onChange={set('newPassword')} autoComplete="new-password" />
          </FormRow>
        </Card>
      </div>
    </div>
  );
}
