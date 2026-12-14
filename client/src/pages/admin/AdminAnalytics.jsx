import { adminApi } from '../../api/endpoints.js';
import { HorizontalBars } from '../../components/charts/Charts.jsx';
import { DetailList, PageHeader, Panel } from '../../components/ui/Layout.jsx';
import { ErrorState, LoadingBlock } from '../../components/ui/States.jsx';
import { useLabels, useMeta } from '../../context/MetaContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { formatHours } from '../../utils/format.js';

const toBars = (counts, label) =>
  Object.entries(counts)
    .map(([code, value]) => ({ label: label(code), value }))
    .sort((a, b) => b.value - a.value);

function sum(counts) {
  return Object.values(counts).reduce((a, b) => a + b, 0);
}

function PriorityRules({ meta }) {
  const labels = useLabels();
  if (!meta) return null;
  const { priorityRules: rules, escalationHours } = meta;
  const p = rules.points;
  return (
    <Panel
      title="Priority matrix"
      description="The transparent, configurable rules used for every complaint (server/src/config/priorityRules.js)."
    >
      <div className="grid gap-x-10 gap-y-5 md:grid-cols-2">
        <DetailList
          items={[
            { label: 'Category base score', value: 'Per problem type (see below)' },
            { label: 'Safety risk', value: `low +${p.safetyRisk.low} · medium +${p.safetyRisk.medium} · high +${p.safetyRisk.high}` },
            { label: 'Severity', value: `medium +${p.severity.medium} · high +${p.severity.high}` },
            { label: 'Sensitive location', value: `+${p.vulnerableLocation} (school, hospital, children…)` },
            { label: 'Wide area affected', value: `+${p.wideAreaImpact}` },
            { label: 'Reported duration', value: p.duration.map((d) => `≥${d.minDays} days +${d.points}`).join(' · ') },
            { label: 'Similar reports nearby', value: `+${p.communityReportEach} each, max +${p.communityReportMax}` },
          ]}
        />
        <DetailList
          items={[
            { label: 'P1 · Critical', value: `${rules.thresholds.P1}+ points, or any high safety risk` },
            { label: 'P2 · Normal', value: `${rules.thresholds.P2}–${rules.thresholds.P1 - 1} points` },
            { label: 'P3 · Low', value: `below ${rules.thresholds.P2} points` },
            { label: 'Escalation (P1)', value: escalationHours.P1 ? `after ${escalationHours.P1} h unresolved` : 'disabled' },
            { label: 'Escalation (P2)', value: escalationHours.P2 ? `after ${escalationHours.P2} h unresolved` : 'disabled' },
          ]}
        />
      </div>
      <div className="mt-5 border-t border-line pt-4">
        <p className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">Base score by problem type</p>
        <div className="flex flex-wrap gap-1.5">
          {meta.categories
            .filter((c) => c.code !== 'unclassified')
            .sort((a, b) => b.baseScore - a.baseScore)
            .map((c) => (
              <span key={c.code} className="rounded-md border border-line px-2 py-0.5 text-xs text-ink-soft">
                {labels.category(c.code)} <span className="font-mono text-ink">{c.baseScore}</span>
                {c.defaultSafety === 'high' && <span className="ml-1 text-p1">· safety</span>}
              </span>
            ))}
        </div>
      </div>
    </Panel>
  );
}

export default function AdminAnalytics() {
  const labels = useLabels();
  const { meta } = useMeta();
  const { data, error, loading, reload } = useAsync(() => adminApi.analytics(), []);

  if (loading && !data) return <LoadingBlock className="py-32" />;
  if (error) return <ErrorState error={error} onRetry={reload} className="py-32" />;

  const total = sum(data.byStatus);
  const engineLabel = { gemini: 'Gemini', keyword: 'Rule engine' };
  const duplicateLabel = { none: 'No duplicate', suspected: 'Suspected, pending', merged: 'Merged', retained: 'Kept separate' };

  return (
    <div className="space-y-6">
      <PageHeader title="Analytics" subtitle={`${total} complaints in total.`} />

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Complaints by problem type">
          <HorizontalBars data={toBars(data.byCategory, labels.category)} labelWidth={200} />
        </Panel>
        <div className="space-y-6">
          <Panel title="Complaint language">
            <HorizontalBars data={toBars(data.byLanguage, labels.language)} labelWidth={90} />
          </Panel>
          <Panel title="Status">
            <HorizontalBars data={toBars(data.byStatus, labels.status)} labelWidth={110} />
          </Panel>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Average resolution time" bodyClassName="px-5 py-2">
          <DetailList
            items={['P1', 'P2', 'P3'].map((p) => ({
              label: labels.priority(p),
              value: data.resolutionByPriority[p] ? formatHours(data.resolutionByPriority[p].avgHours) : '—',
              hint: data.resolutionByPriority[p] ? `${data.resolutionByPriority[p].count} resolved` : undefined,
            }))}
          />
        </Panel>
        <Panel title="AI & input" bodyClassName="px-5 py-2">
          <DetailList
            items={[
              ...Object.entries(data.byEngine).map(([code, count]) => ({ label: `Analyzed by ${engineLabel[code] ?? code}`, value: count })),
              ...Object.entries(data.byInputMode).map(([code, count]) => ({ label: code === 'voice' ? 'Voice complaints' : 'Typed complaints', value: count })),
            ]}
          />
        </Panel>
        <Panel title="Duplicate handling" bodyClassName="px-5 py-2">
          <DetailList
            items={Object.entries(data.byDuplicateStatus).map(([code, count]) => ({ label: duplicateLabel[code] ?? code, value: count }))}
          />
        </Panel>
      </div>

      <PriorityRules meta={meta} />
    </div>
  );
}
