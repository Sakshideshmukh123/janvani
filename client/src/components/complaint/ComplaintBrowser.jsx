import { CopyCheck, HelpCircle, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { adminApi } from '../../api/endpoints.js';
import { useLabels } from '../../context/MetaContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useI18n } from '../../i18n/LanguageContext.jsx';
import { relativeTime } from '../../utils/format.js';
import { DemoBadge, EscalationBadge, PriorityBadge, StatusBadge } from '../ui/Badges.jsx';
import { FilterSelect } from '../ui/Field.jsx';
import { Pagination } from '../ui/Layout.jsx';
import { EmptyState, ErrorState, LoadingBlock } from '../ui/States.jsx';
import { DEPARTMENT_CODES, FLAG_LABELS, PRIORITIES, STATUSES } from './adminConstants.js';

const FILTER_KEYS = ['search', 'department', 'priority', 'status', 'flag', 'sort'];

function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/**
 * Searchable, filterable, paginated complaint table for administrators.
 * With syncUrl, filters live in the URL so views can be linked (e.g. ?flag=escalated).
 */
export function ComplaintBrowser({ limit = 15, syncUrl = false, showFlags = true }) {
  const { t } = useI18n();
  const labels = useLabels();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [localFilters, setLocalFilters] = useState({});
  const filters = syncUrl ? Object.fromEntries(FILTER_KEYS.map((key) => [key, params.get(key) ?? ''])) : localFilters;
  const page = Number((syncUrl ? params.get('page') : localFilters.page) || 1);

  const [searchText, setSearchText] = useState(filters.search ?? '');
  const search = useDebounced(searchText.trim());

  const setFilter = (key, value) => {
    if (syncUrl) {
      const next = new URLSearchParams(params);
      if (value) next.set(key, value);
      else next.delete(key);
      if (key !== 'page') next.delete('page');
      setParams(next, { replace: true });
    } else {
      setLocalFilters((prev) => ({ ...prev, [key]: value, ...(key !== 'page' ? { page: 1 } : {}) }));
    }
  };

  useEffect(() => {
    if ((filters.search ?? '') !== search) setFilter('search', search);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const query = { ...filters, page, limit };
  Object.keys(query).forEach((key) => !query[key] && delete query[key]);
  const queryKey = JSON.stringify(query);
  const { data, error, loading, reload } = useAsync(() => adminApi.complaints(JSON.parse(queryKey)), [queryKey]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
        <label className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search ID, text, locality…"
            aria-label="Search complaints"
            className="h-9 w-full rounded-lg border border-line-strong bg-surface pr-3 pl-9 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/25 focus:outline-none"
          />
        </label>
        <FilterSelect label="Department" value={filters.department ?? ''} onChange={(e) => setFilter('department', e.target.value)}>
          <option value="">All departments</option>
          {DEPARTMENT_CODES.map((code) => (
            <option key={code} value={code}>
              {labels.department(code)}
            </option>
          ))}
          <option value="unassigned">Unassigned</option>
        </FilterSelect>
        <FilterSelect label="Priority" value={filters.priority ?? ''} onChange={(e) => setFilter('priority', e.target.value)}>
          <option value="">All priorities</option>
          {PRIORITIES.map((code) => (
            <option key={code} value={code}>
              {labels.priority(code)}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Status" value={filters.status ?? ''} onChange={(e) => setFilter('status', e.target.value)}>
          <option value="">All statuses</option>
          <option value="open">Open (not resolved)</option>
          {STATUSES.map((code) => (
            <option key={code} value={code}>
              {labels.status(code)}
            </option>
          ))}
        </FilterSelect>
        {showFlags && (
          <FilterSelect label="Flag" value={filters.flag ?? ''} onChange={(e) => setFilter('flag', e.target.value)}>
            <option value="">No flag filter</option>
            {Object.entries(FLAG_LABELS).map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </FilterSelect>
        )}
      </div>

      {loading && !data && <LoadingBlock />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && data.items.length === 0 && <EmptyState title="No complaints match these filters." />}
      {data && data.items.length > 0 && (
        <div className={`overflow-x-auto ${loading ? 'opacity-60' : ''}`}>
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-muted">
                <th className="px-5 py-2.5 font-medium">Complaint</th>
                <th className="px-3 py-2.5 font-medium">Problem</th>
                <th className="px-3 py-2.5 font-medium">Department</th>
                <th className="px-3 py-2.5 font-medium">Priority</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="px-5 py-2.5 text-right font-medium">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.items.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => navigate(`/admin/complaints/${c.id}`)}
                  className="cursor-pointer align-top transition-colors hover:bg-canvas"
                >
                  <td className="px-5 py-3">
                    <a
                      href={`/admin/complaints/${c.id}`}
                      onClick={(event) => {
                        event.preventDefault();
                        navigate(`/admin/complaints/${c.id}`);
                      }}
                      className="font-mono text-[13px] font-medium text-ink hover:text-brand-700"
                    >
                      {c.complaintId}
                    </a>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {c.isDemo && <DemoBadge />}
                      <EscalationBadge escalation={c.escalation} />
                      {c.duplicateStatus === 'suspected' && (
                        <span title="Possible duplicate" className="inline-flex items-center gap-1 text-xs text-p2">
                          <CopyCheck className="size-3.5" aria-hidden /> Duplicate?
                        </span>
                      )}
                      {c.needsManualReview && (
                        <span title="Needs manual review" className="inline-flex items-center gap-1 text-xs text-p2">
                          <HelpCircle className="size-3.5" aria-hidden /> Review
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="max-w-72 px-3 py-3">
                    <p className="text-ink">{labels.category(c.category)}</p>
                    <p className="truncate text-xs text-muted" title={c.description}>
                      {c.locality} · {c.description}
                    </p>
                  </td>
                  <td className="px-3 py-3 text-ink-soft">{c.department ? labels.department(c.department) : <span className="text-p2">Unassigned</span>}</td>
                  <td className="px-3 py-3">
                    <PriorityBadge priority={c.priority} compact />
                  </td>
                  <td className="px-3 py-3">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="px-5 py-3 text-right text-xs whitespace-nowrap text-muted">{relativeTime(c.createdAt, t)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && (
        <div className="flex items-center justify-between">
          <Pagination page={data.page} pages={data.pages} onChange={(next) => setFilter('page', String(next))} />
        </div>
      )}
      {data && data.pages <= 1 && data.total > 0 && (
        <p className="border-t border-line px-5 py-2.5 text-xs text-muted">{data.total} complaint(s)</p>
      )}
    </div>
  );
}
