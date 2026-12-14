import { AlertTriangle, CheckCircle2, Circle, CircleDot, Clock, Eye, UserCheck, XCircle } from 'lucide-react';
import { useI18n } from '../../i18n/LanguageContext.jsx';

const PRIORITY_STYLES = {
  P1: 'bg-p1-bg text-p1 border-p1-line',
  P2: 'bg-p2-bg text-p2 border-p2-line',
  P3: 'bg-p3-bg text-p3 border-p3-line',
};

export function PriorityBadge({ priority, compact = false }) {
  const { t } = useI18n();
  if (!priority) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap ${PRIORITY_STYLES[priority]}`}
    >
      {priority === 'P1' && <AlertTriangle className="size-3" aria-hidden />}
      {compact ? priority : t(`priority.${priority}`)}
    </span>
  );
}

const STATUS_STYLES = {
  submitted: { className: 'text-ink-soft bg-canvas border-line-strong', icon: Circle },
  under_review: { className: 'text-ink-soft bg-canvas border-line-strong', icon: Eye },
  assigned: { className: 'text-brand-700 bg-brand-50 border-brand-200', icon: UserCheck },
  in_progress: { className: 'text-brand-700 bg-brand-50 border-brand-200', icon: CircleDot },
  resolved: { className: 'text-p3 bg-p3-bg border-p3-line', icon: CheckCircle2 },
  rejected: { className: 'text-muted bg-canvas border-line-strong', icon: XCircle },
};

export function StatusBadge({ status }) {
  const { t } = useI18n();
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.submitted;
  const Icon = style.icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs font-medium whitespace-nowrap ${style.className}`}>
      <Icon className="size-3" aria-hidden />
      {t(`status.${status}`)}
    </span>
  );
}

export function DemoBadge() {
  const { t } = useI18n();
  return (
    <span
      title="Seeded demonstration record"
      className="inline-flex items-center rounded border border-dashed border-line-strong px-1.5 text-[11px] font-medium tracking-wide text-muted uppercase"
    >
      {t('common.demo')}
    </span>
  );
}

export function EscalationBadge({ escalation }) {
  if (!escalation?.escalated) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-p1 px-1.5 py-0.5 text-xs font-medium whitespace-nowrap text-white">
      <Clock className="size-3" aria-hidden />
      Overdue {escalation.overdueByHours}h
    </span>
  );
}

export function Tag({ children, tone = 'neutral' }) {
  const tones = {
    neutral: 'bg-canvas text-ink-soft border-line',
    brand: 'bg-brand-50 text-brand-700 border-brand-100',
    warn: 'bg-p2-bg text-p2 border-p2-line',
    danger: 'bg-p1-bg text-p1 border-p1-line',
  };
  return <span className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-xs ${tones[tone]}`}>{children}</span>;
}
