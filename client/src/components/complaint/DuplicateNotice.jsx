import { CopyCheck } from 'lucide-react';
import { useLabels } from '../../context/MetaContext.jsx';
import { useI18n } from '../../i18n/LanguageContext.jsx';
import { formatDate } from '../../utils/format.js';
import { InlineAlert } from '../ui/States.jsx';

/** "Similar complaint already exists in this area." with the matching complaints and why they matched. */
export function DuplicateNotice({ duplicates }) {
  const { t, lang } = useI18n();
  const labels = useLabels();
  if (!duplicates?.length) return null;
  const reasonText = (reason, dup) => t(`duplicate.${reason}`, { distance: dup.distanceMeters });

  return (
    <InlineAlert tone="warn" icon={CopyCheck}>
      <p className="font-semibold">{t('duplicate.title')}</p>
      <p className="mt-0.5 text-[13px]">{t('duplicate.body')}</p>
      <ul className="mt-2 space-y-1.5 text-[13px]">
        {duplicates.map((dup) => (
          <li key={dup.complaintId} className="text-ink-soft">
            <span className="font-mono font-medium text-ink">{dup.complaintId}</span>
            {dup.category && <> · {labels.category(dup.category)}</>}
            {dup.status && <> · {labels.status(dup.status)}</>}
            {dup.createdAt && <> · {formatDate(dup.createdAt, lang)}</>}
            <span className="block text-xs text-muted">
              {dup.reasons.map((reason) => reasonText(reason, dup)).join(' · ')} · {Math.round(dup.score * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </InlineAlert>
  );
}
