import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { parseApiError } from '../../api/client.js';
import { Button } from '../../components/ui/Button.jsx';
import { TextInput } from '../../components/ui/Field.jsx';
import { InlineAlert, useErrorMessage } from '../../components/ui/States.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useI18n } from '../../i18n/LanguageContext.jsx';
import { AuthCard } from './AuthCard.jsx';

/**
 * Demo accounts are only shown in development, and only if they are configured in client/.env.local.
 * Nothing is hardcoded in the source.
 */
const DEMO_ACCOUNTS = import.meta.env.DEV
  ? [
      { role: 'demoCitizen', email: import.meta.env.VITE_DEMO_CITIZEN_EMAIL, password: import.meta.env.VITE_DEMO_CITIZEN_PASSWORD },
      { role: 'demoAdmin', email: import.meta.env.VITE_DEMO_ADMIN_EMAIL, password: import.meta.env.VITE_DEMO_ADMIN_PASSWORD },
    ].filter((account) => account.email && account.password)
  : [];

export default function Login() {
  const { t } = useI18n();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const errorMessage = useErrorMessage();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const user = await login(form);
      const fallback = user.role === 'admin' ? '/admin' : '/citizen';
      const from = location.state?.from;
      const allowed = from && from.startsWith(user.role === 'admin' ? '/admin' : '/citizen');
      navigate(allowed ? from : fallback, { replace: true });
    } catch (err) {
      setErrors(parseApiError(err).fields);
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      title={t('auth.loginTitle')}
      subtitle={t('auth.loginSubtitle')}
      footer={
        <>
          {t('auth.noAccount')}{' '}
          <Link to="/register" className="font-medium text-brand-700 hover:underline">
            {t('nav.register')}
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {error && !Object.keys(errors).length && <InlineAlert>{errorMessage(error)}</InlineAlert>}
        <TextInput
          label={t('auth.email')}
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={update('email')}
          error={errors.email}
          required
        />
        <TextInput
          label={t('auth.password')}
          type="password"
          autoComplete="current-password"
          value={form.password}
          onChange={update('password')}
          error={errors.password}
          required
        />
        <Button type="submit" className="w-full" loading={submitting}>
          {t('auth.submitLogin')}
        </Button>
      </form>

      {DEMO_ACCOUNTS.length > 0 && (
        <div className="mt-6 rounded-lg border border-dashed border-line-strong px-4 py-3">
          <p className="text-xs font-medium text-muted">{t('auth.demoAccounts')}</p>
          <ul className="mt-2 space-y-1.5">
            {DEMO_ACCOUNTS.map((account) => (
              <li key={account.email} className="flex items-center justify-between gap-3 text-[13px]">
                <span className="min-w-0 truncate">
                  <span className="font-medium">{t(`auth.${account.role}`)}</span>
                  <span className="text-muted"> · {account.email}</span>
                </span>
                <button
                  type="button"
                  className="shrink-0 font-medium text-brand-700 hover:underline"
                  onClick={() => setForm({ email: account.email, password: account.password })}
                >
                  {t('auth.useDemo')}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </AuthCard>
  );
}
