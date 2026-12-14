import { Check, MessageSquareText } from 'lucide-react';
import { useState } from 'react';
import { parseApiError } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useI18n } from '../../i18n/LanguageContext.jsx';
import { Button } from '../ui/Button.jsx';
import { TextInput } from '../ui/Field.jsx';
import { Panel } from '../ui/Layout.jsx';
import { InlineAlert, useErrorMessage } from '../ui/States.jsx';

/** Mobile number + SMS opt-in for the signed-in user (citizen or admin). */
export function SmsSettings({ description, optInLabel, onSaved }) {
  const { t } = useI18n();
  const { user, updatePreferences } = useAuth();
  const errorMessage = useErrorMessage();
  const [phone, setPhone] = useState(user.phone ?? '');
  const [optIn, setOptIn] = useState(Boolean(user.smsOptIn));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);

  const hasPhone = phone.trim().length > 0;
  const dirty = phone.trim() !== (user.phone ?? '') || (hasPhone && optIn) !== Boolean(user.smsOptIn);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const updated = await updatePreferences({ phone: phone.trim(), smsOptIn: hasPhone && optIn });
      setPhone(updated.phone ?? '');
      setOptIn(updated.smsOptIn);
      setSaved(true);
      onSaved?.(updated);
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  const fieldError = error && parseApiError(error).fields.phone ? t('sms.invalidPhone') : null;

  return (
    <Panel title={t('sms.settingsTitle')} description={description ?? t('sms.settingsDescription')}>
      <form onSubmit={save} className="space-y-3" noValidate>
        {error && !fieldError && <InlineAlert>{errorMessage(error)}</InlineAlert>}
        <TextInput
          label={t('sms.phone')}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="98765 43210"
          value={phone}
          onChange={(event) => {
            setPhone(event.target.value);
            setSaved(false);
          }}
          error={fieldError}
          hint={t('sms.phoneHint')}
        />
        <label className={`flex items-start gap-2.5 text-sm ${hasPhone ? 'text-ink' : 'text-muted'}`}>
          <input
            type="checkbox"
            className="mt-0.5 size-4 accent-brand-600"
            checked={hasPhone && optIn}
            disabled={!hasPhone}
            onChange={(event) => {
              setOptIn(event.target.checked);
              setSaved(false);
            }}
          />
          <span>{optInLabel ?? t('sms.optIn')}</span>
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="flex items-center gap-1.5 text-[13px] text-muted">
            <MessageSquareText className="size-4 shrink-0" aria-hidden />
            {user.smsOptIn && user.phone ? t('sms.on', { phone: user.phone }) : hasPhone ? t('sms.off') : t('sms.needPhone')}
          </p>
          <div className="flex items-center gap-2">
            {saved && !dirty && (
              <span className="flex items-center gap-1 text-[13px] text-brand-700">
                <Check className="size-4" aria-hidden />
                {t('sms.saved')}
              </span>
            )}
            <Button type="submit" size="sm" variant="secondary" loading={saving} disabled={!dirty}>
              {t('sms.save')}
            </Button>
          </div>
        </div>
      </form>
    </Panel>
  );
}
