import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Gem, LogIn, Languages } from 'lucide-react';
import { useI18n, LANGS, LANG_META } from '../../lib/i18n.jsx';
import { errMsg } from '../../lib/api.js';
import { useAuth } from '../auth.jsx';
import { useAdminLang } from '../AdminApp.jsx';
import { Button, Input, FormRow } from '../ui.jsx';

export default function Login() {
  const { t, lang } = useI18n();
  const { setLang } = useAdminLang();
  const { user, login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/admin" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email, password);
      nav(loc.state?.from || '/admin', { replace: true });
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };
  const other = LANGS.find((l) => l !== lang);

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-zinc-950 lg:block">
        <img src="/uploads/stone-nero.svg" alt="" className="absolute inset-0 size-full object-cover opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <Gem className="mb-6 size-10 text-amber-400" strokeWidth={1.4} />
          <h2 className="max-w-md text-3xl font-bold leading-snug">{t('login.headline')}</h2>
          <p className="mt-3 max-w-md text-zinc-300">{t('login.sub')}</p>
        </div>
      </div>
      <div className="flex flex-col p-6 sm:p-10">
        <div className="flex justify-end">
          <Button variant="ghost" size="sm" icon={Languages} onClick={() => setLang(other)}>
            {LANG_META[other].label}
          </Button>
        </div>
        <div className="m-auto w-full max-w-sm">
          <div className="mb-8">
            <span className="mb-5 grid size-12 place-items-center rounded-xl bg-zinc-900 text-amber-400">
              <Gem className="size-6" strokeWidth={1.6} />
            </span>
            <h1 className="text-2xl font-bold">{t('login.title')}</h1>
            <p className="mt-1 text-sm text-zinc-500">{t('login.subtitle')}</p>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <FormRow label={t('common.email')}>
              <Input type="email" dir="ltr" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" autoFocus />
            </FormRow>
            <FormRow label={t('common.password')}>
              <Input type="password" dir="ltr" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            </FormRow>
            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <Button type="submit" size="lg" className="w-full justify-center" loading={busy} icon={LogIn}>
              {t('login.submit')}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
