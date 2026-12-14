import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { useLabels } from '../../context/MetaContext.jsx';
import { useI18n } from '../../i18n/LanguageContext.jsx';
import { formatDate } from '../../utils/format.js';
import { DemoBadge, PriorityBadge, StatusBadge } from '../ui/Badges.jsx';

/** Row list of a citizen's complaints; collapses gracefully on small screens. */
export function CitizenComplaintList({ items }) {
  const { lang } = useI18n();
  const labels = useLabels();
  return (
    <ul className="divide-y divide-line">
      {items.map((c) => (
        <li key={c.id}>
          <Link
            to={`/citizen/complaints/${c.complaintId}`}
            className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-canvas"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[13px] font-medium">{c.complaintId}</span>
                <StatusBadge status={c.status} />
                <PriorityBadge priority={c.priority} compact />
                {c.isDemo && <DemoBadge />}
              </div>
              <p className="mt-1 truncate text-sm text-ink">{labels.category(c.category)}</p>
              <p className="truncate text-[13px] text-muted">
                {labels.department(c.department)} · {c.locality} · {formatDate(c.createdAt, lang)}
              </p>
            </div>
            <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
