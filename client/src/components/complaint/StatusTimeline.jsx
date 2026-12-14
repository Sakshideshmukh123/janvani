import { useI18n } from '../../i18n/LanguageContext.jsx';
import { formatDate } from '../../utils/format.js';

const DOT = {
  resolved: 'bg-p3 ring-p3-bg',
  rejected: 'bg-muted ring-canvas',
};

/** Vertical, timestamped status history (newest first). */
export function StatusTimeline({ history = [] }) {
  const { t, lang } = useI18n();
  const items = [...history].reverse();
  return (
    <ol className="relative">
      {items.map((entry, index) => (
        <li key={`${entry.status}-${entry.at}-${index}`} className="relative flex gap-3 pb-5 last:pb-0">
          {index < items.length - 1 && <span className="absolute top-4 left-[5px] h-full w-px bg-line" aria-hidden />}
          <span
            className={`relative mt-1.5 size-[11px] shrink-0 rounded-full ring-4 ${
              DOT[entry.status] ?? (index === 0 ? 'bg-brand-600 ring-brand-50' : 'bg-line-strong ring-surface')
            }`}
            aria-hidden
          />
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink">{t(`status.${entry.status}`)}</p>
            <p className="text-xs text-muted">{formatDate(entry.at, lang, { withTime: true })}</p>
            {entry.note && <p className="mt-1 text-[13px] text-ink-soft">{entry.note}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
