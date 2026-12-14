import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { parseApiError } from '../../api/client.js';
import { Button } from '../../components/ui/Button.jsx';
import { Select, TextInput } from '../../components/ui/Field.jsx';
import { InlineAlert, useErrorMessage } from '../../components/ui/States.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { LANGUAGES, useI18n } from '../../i18n/LanguageContext.jsx';
import { AuthCard } from './AuthCard.jsx';

export default function Register() {
  const { t, lang } = useI18n();
  const { register } = useAuth();
  const navigate = useNavigate();
  const errorMessage = useErrorMessage();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    preferredLanguage: lang,
    phone: '',
    smsOptIn: false,
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setErrors({});
    try {
      const phone = form.phone.trim();
      await register({ ...form, phone: phone || undefined, smsOptIn: Boolean(phone) && form.smsOptIn });
      navigate('/citizen', { replace: true });
    } catch (err) {
      setErrors(parseApiError(err).fields);
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      title={t('auth.registerTitle')}
      subtitle={t('auth.registerSubtitle')}
      footer={
        <>
          {t('auth.haveAccount')}{' '}
          <Link to="/login" className="font-medium text-brand-700 hover:underline">
            {t('nav.login')}
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {error && !Object.keys(errors).length && <InlineAlert>{errorMessage(error)}</InlineAlert>}
        <TextInput label={t('auth.name')} autoComplete="name" value={form.name} onChange={update('name')} error={errors.name} required />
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
          autoComplete="new-password"
          value={form.password}
          onChange={update('password')}
          error={errors.password}
          hint={t('auth.passwordHint')}
          required
        />
        <Select label={t('auth.preferredLanguage')} value={form.preferredLanguage} onChange={update('preferredLanguage')}>
          {LANGUAGES.map((code) => (
            <option key={code} value={code}>
              {t(`languageName.${code}`)}
            </option>
          ))}
        </Select>
        <TextInput
          label={t('sms.phone')}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="98765 43210"
          value={form.phone}
          onChange={update('phone')}
          error={errors.phone && t('sms.invalidPhone')}
          hint={t('sms.phoneHint')}
          optional
          optionalLabel={t('common.optional')}
        />
        <label className={`flex items-start gap-2.5 text-sm ${form.phone.trim() ? 'text-ink' : 'text-muted'}`}>
          <input
            type="checkbox"
            className="mt-0.5 size-4 accent-brand-600"
            checked={Boolean(form.phone.trim()) && form.smsOptIn}
            disabled={!form.phone.trim()}
            onChange={(event) => setForm((prev) => ({ ...prev, smsOptIn: event.target.checked }))}
          />
          <span>{t('sms.optIn')}</span>
        </label>
        <Button type="submit" className="w-full" loading={submitting}>
          {t('auth.submitRegister')}
        </Button>
      </form>
    </AuthCard>
  );
}
