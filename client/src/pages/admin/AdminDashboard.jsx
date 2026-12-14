import { AlertTriangle, ArrowRight, Layers } from 'lucide-react';
import { Link } from 'react-router';
import { adminApi } from '../../api/endpoints.js';
import { CHART_COLORS, HorizontalBars, StackedBars, TrendChart } from '../../components/charts/Charts.jsx';
import { ComplaintBrowser } from '../../components/complaint/ComplaintBrowser.jsx';
import { DemoBadge, PriorityBadge } from '../../components/ui/Badges.jsx';
import { PageHeader, Panel } from '../../components/ui/Layout.jsx';
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States.jsx';
import { useLabels } from '../../context/MetaContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { formatHours } from '../../utils/format.js';

function StatStrip({ summary }) {
  const stats = [
    { label: 'Total complaints', value: summary.total, to: '/admin/complaints' },
    { label: 'Pending', value: summary.pending, to: '/admin/complaints?status=open' },
    { label: 'Critical (P1) open', value: summary.critical, to: '/admin/complaints?status=open&priority=P1', tone: 'text-p1' },
    { label: 'Resolved', value: summary.resolved, to: '/admin/complaints?status=resolved' },
  ];
  return (
    <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-line bg-surface lg:grid-cols-4">
      {stats.map((stat, index) => (
        <Link
          key={stat.label}
          to={stat.to}
          className={`px-5 py-4 transition-colors hover:bg-canvas ${index > 0 ? 'border-line lg:border-l' : ''} ${
            index % 2 === 1 ? 'border-l' : ''
          } ${index > 1 ? 'border-t lg:border-t-0' : ''}`}
        >
          <p className={`text-[28px] leading-none font-semibold tabular-nums ${stat.tone ?? 'text-ink'}`}>{stat.value}</p>
          <p className="mt-2 text-[13px] text-muted">{stat.label}</p>
        </Link>
      ))}
    </div>
  );
}

function EscalationPanel({ escalations, count }) {
  const labels = useLabels();
  return (
    <Panel
      title="Escalation watch"
      description="Open complaints past their configured time limit. Internal flag only — no external authority is notified."
      bodyClassName=""
      actions={
        count > 0 && (
          <Link to="/admin/complaints?flag=escalated" className="text-sm font-medium text-brand-700 hover:underline">
            All {count}
          </Link>
        )
      }
    >
      {escalations.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-muted">No complaints are past their time limit.</p>
      ) : (
        <ul className="divide-y divide-line">
          {escalations.map((c) => (
            <li key={c.id}>
              <Link to={`/admin/complaints/${c.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-canvas">
                <AlertTriangle className="size-4 shrink-0 text-p1" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-mono font-medium">{c.complaintId}</span>
                    <PriorityBadge priority={c.priority} compact />
                    {c.isDemo && <DemoBadge />}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {labels.category(c.category)} · {c.locality} · {labels.status(c.status)}
                  </p>
                </div>
                <div className="text-right text-xs">
                  <p className="font-medium text-p1 tabular-nums">{formatHours(c.escalation.hoursOpen)} open</p>
                  <p className="text-muted">limit {c.escalation.thresholdHours} h</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function ClusterList({ clusters }) {
  const labels = useLabels();
  if (!clusters.length) return <p className="px-5 py-8 text-center text-sm text-muted">No area-level clusters right now.</p>;
  return (
    <ul className="divide-y divide-line">
      {clusters.map((cluster) => (
        <li key={`${cluster.locality}-${cluster.category}`} className="flex items-center gap-3 px-5 py-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 font-semibold text-brand-700 tabular-nums">
            {cluster.count}
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium">{labels.category(cluster.category)}</span>
              <span className="text-muted">in {cluster.locality}</span>
              {cluster.isDemo && <DemoBadge />}
            </p>
            <p className="truncate text-xs text-muted">{cluster.complaintIds.join(', ')}</p>
          </div>
          <PriorityBadge priority={cluster.highestPriority} compact />
        </li>
      ))}
    </ul>
  );
}

export default function AdminDashboard() {
  const labels = useLabels();
  const { data, error, loading, reload } = useAsync(() => adminApi.dashboard(), []);

  if (loading && !data) return <LoadingBlock className="py-32" />;
  if (error) return <ErrorState error={error} onRetry={reload} className="py-32" />;

  const departmentData = Object.entries(data.byDepartment)
    .map(([code, value]) => ({ label: code === 'unassigned' ? 'Unassigned' : labels.department(code), value }))
    .sort((a, b) => b.value - a.value);
  const priorityData = ['P1', 'P2', 'P3'].map((p) => ({
    label: labels.priority(p),
    value: data.byPriority[p] ?? 0,
    color: CHART_COLORS.priority[p],
  }));
  const resolutionData = data.resolution.map((row) => ({
    label: labels.department(row.department),
    resolved: row.resolved,
    open: row.open,
  }));

  return (
    <div className="space-y-6">
      <PageHeader title="Overview" subtitle="Complaint intake, urgency and resolution across all departments." />
      <StatStrip summary={data.summary} />

      <div className="grid gap-6 xl:grid-cols-2">
        <EscalationPanel escalations={data.escalations} count={data.summary.escalated} />
        <Panel
          title="Community issue clusters"
          description="Several open reports of the same problem in one locality (last 30 days)."
          bodyClassName=""
          actions={
            <Link to="/admin/map" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
              <Layers className="size-4" aria-hidden /> Map
            </Link>
          }
        >
          <ClusterList clusters={data.clusters} />
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Weekly trend" description="Complaints submitted and resolved per week (last 8 weeks).">
          <TrendChart data={data.weeklyTrend} />
        </Panel>
        <Panel title="Open complaints by priority">
          <HorizontalBars data={priorityData} labelWidth={110} name="Open complaints" />
          <p className="mt-2 text-xs text-muted">{data.summary.needsReview} open complaint(s) need manual department review.</p>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Complaints by department">
          {departmentData.length ? <HorizontalBars data={departmentData} /> : <EmptyState title="No complaints yet." />}
        </Panel>
        <Panel title="Resolution by department" description="Resolved vs still open.">
          <StackedBars
            data={resolutionData}
            keys={[
              { key: 'resolved', name: 'Resolved' },
              { key: 'open', name: 'Open' },
            ]}
          />
        </Panel>
      </div>

      <Panel
        title="Recent complaints"
        bodyClassName=""
        actions={
          <Link to="/admin/complaints" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
            All complaints <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      >
        <ComplaintBrowser limit={8} showFlags={false} />
      </Panel>
    </div>
  );
}
