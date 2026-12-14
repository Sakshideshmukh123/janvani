import { AlertCircle, Inbox, Loader2 } from 'lucide-react';
import { parseApiError } from '../../api/client.js';
import { useI18n } from '../../i18n/LanguageContext.jsx';
import { Button } from './Button.jsx';

export function Spinner({ className = 'size-5' }) {
  return <Loader2 className={`animate-spin text-muted ${className}`} aria-hidden />;
}

export function LoadingBlock({ label, className = 'py-16' }) {
  const { t } = useI18n();
  return (
    <div className={`flex items-center justify-center gap-2 text-sm text-muted ${className}`} role="status">
      <Spinner className="size-4" />
      {label ?? t('common.loading')}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, children, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <Icon className="mb-3 size-8 text-line-strong" aria-hidden />
      <p className="font-medium text-ink">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function useErrorMessage() {
  const { t } = useI18n();
  return (error) => {
    if (!error) return null;
    const parsed = parseApiError(error);
    if (parsed.network) return t('errors.network');
    return parsed.message ?? t('errors.generic');
  };
}

export function ErrorState({ error, onRetry, className = 'py-12' }) {
  const { t } = useI18n();
  const message = useErrorMessage()(error);
  return (
    <div className={`flex flex-col items-center text-center ${className}`} role="alert">
      <AlertCircle className="mb-2 size-6 text-p1" aria-hidden />
      <p className="text-sm text-ink">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry}>
          {t('common.retry')}
        </Button>
      )}
    </div>
  );
}

export function InlineAlert({ tone = 'error', icon: Icon = AlertCircle, children }) {
  const tones = {
    error: 'border-p1-line bg-p1-bg text-p1',
    warn: 'border-p2-line bg-p2-bg text-p2',
    info: 'border-brand-100 bg-brand-50 text-brand-800',
  };
  return (
    <div className={`flex gap-2.5 rounded-lg border px-3.5 py-3 text-sm ${tones[tone]}`} role={tone === 'error' ? 'alert' : undefined}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
