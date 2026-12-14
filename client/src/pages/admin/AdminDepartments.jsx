import { useState } from 'react';
import { Link } from 'react-router';
import { adminApi } from '../../api/endpoints.js';
import { PageHeader, Panel } from '../../components/ui/Layout.jsx';
import { ErrorState, InlineAlert, LoadingBlock, useErrorMessage } from '../../components/ui/States.jsx';
import { useLabels } from '../../context/MetaContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { formatHours } from '../../utils/format.js';

function Toggle({ checked, onChange, disabled, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${
        checked ? 'bg-brand-600' : 'bg-line-strong'
      }`}
    >
      <span className={`inline-block size-4 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4.5' : 'translate-x-0.5'}`} />
    </button>
  );
}

export default function AdminDepartments() {
  const labels = useLabels();
  const errorMessage = useErrorMessage();
  const { data, error, loading, reload, setData } = useAsync(() => adminApi.departments(), []);
  const [saving, setSaving] = useState(null);
  const [saveError, setSaveError] = useState(null);

  const toggle = async (dept, active) => {
    setSaving(dept.id);
    setSaveError(null);
    try {
      setData(await adminApi.updateDepartment(dept.id, { active }));
    } catch (err) {
      setSaveError(err);
    } finally {
      setSaving(null);
    }
  };

  if (loading && !data) return <LoadingBlock className="py-32" />;
  if (error) return <ErrorState error={error} onRetry={reload} className="py-32" />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Departments"
        subtitle="Workload and performance per department. Inactive departments stop receiving AI routing; new complaints for them go to manual review."
      />
      {saveError && <InlineAlert>{errorMessage(saveError)}</InlineAlert>}
      <Panel bodyClassName="overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th className="px-5 py-2.5 font-medium">Department</th>
              <th className="px-3 py-2.5 text-right font-medium">Total</th>
              <th className="px-3 py-2.5 text-right font-medium">Open</th>
              <th className="px-3 py-2.5 text-right font-medium">Critical open</th>
              <th className="px-3 py-2.5 text-right font-medium">Escalated</th>
              <th className="px-3 py-2.5 font-medium">Resolution rate</th>
              <th className="px-3 py-2.5 text-right font-medium">Avg. resolution</th>
              <th className="px-5 py-2.5 font-medium">Active</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.departments.map((dept) => (
              <tr key={dept.code} className={dept.active ? '' : 'bg-canvas/70'}>
                <td className="px-5 py-3.5">
                  <Link to={`/admin/complaints?department=${dept.code}`} className="font-medium text-ink hover:text-brand-700">
                    {labels.department(dept.code)}
                  </Link>
                  <p className="max-w-sm text-xs text-muted">{dept.description}</p>
                </td>
                <td className="px-3 py-3.5 text-right tabular-nums">{dept.total}</td>
                <td className="px-3 py-3.5 text-right tabular-nums">{dept.open}</td>
                <td className={`px-3 py-3.5 text-right tabular-nums ${dept.critical ? 'font-semibold text-p1' : ''}`}>{dept.critical}</td>
                <td className={`px-3 py-3.5 text-right tabular-nums ${dept.escalated ? 'font-semibold text-p1' : ''}`}>
                  {dept.escalated ? (
                    <Link to={`/admin/complaints?department=${dept.code}&flag=escalated`} className="hover:underline">
                      {dept.escalated}
                    </Link>
                  ) : (
                    0
                  )}
                </td>
                <td className="px-3 py-3.5">
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 w-24 overflow-hidden rounded-full bg-canvas">
                      <span className="block h-full rounded-full bg-brand-500" style={{ width: `${dept.resolutionRate}%` }} />
                    </span>
                    <span className="text-xs tabular-nums">{dept.resolutionRate}%</span>
                  </div>
                </td>
                <td className="px-3 py-3.5 text-right tabular-nums">{formatHours(dept.avgResolutionHours)}</td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <Toggle
                      checked={dept.active}
                      disabled={saving === dept.id}
                      onChange={(active) => toggle(dept, active)}
                      label={`${labels.department(dept.code)} active`}
                    />
                    <span className="text-xs text-muted">{dept.active ? 'Active' : 'Inactive'}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
