import { ArrowLeft, Clock, CopyCheck, GitMerge, Mic } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { assetUrl } from '../../api/client.js';
import { adminApi, complaintApi } from '../../api/endpoints.js';
import { AnalysisPanel } from '../../components/complaint/AnalysisPanel.jsx';
import { DEPARTMENT_CODES, STATUS_TRANSITIONS } from '../../components/complaint/adminConstants.js';
import { LocationMap } from '../../components/complaint/LocationMap.jsx';
import { SmsMessageList } from '../../components/complaint/SmsMessageList.jsx';
import { StatusTimeline } from '../../components/complaint/StatusTimeline.jsx';
import { DemoBadge, EscalationBadge, PriorityBadge, StatusBadge, Tag } from '../../components/ui/Badges.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Select, TextArea } from '../../components/ui/Field.jsx';
import { DetailList, Panel } from '../../components/ui/Layout.jsx';
import { ErrorState, InlineAlert, LoadingBlock, useErrorMessage } from '../../components/ui/States.jsx';
import { useLabels } from '../../context/MetaContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { formatDate, formatHours } from '../../utils/format.js';

const REASON_LABELS = {
  same_category: 'same problem',
  same_department: 'same department',
  same_locality: 'same locality',
  nearby_location: 'nearby',
  similar_description: 'similar wording',
};

function useAction(onDone) {
  const [state, setState] = useState({ busy: null, error: null });
  const run = async (name, action) => {
    setState({ busy: name, error: null });
    try {
      onDone(await action());
      setState({ busy: null, error: null });
      return true;
    } catch (error) {
      setState({ busy: null, error });
      return false;
    }
  };
  return { ...state, run };
}

function StatusForm({ complaint, action }) {
  const labels = useLabels();
  const options = STATUS_TRANSITIONS[complaint.status] ?? [];
  const [status, setStatus] = useState(options[0] ?? '');
  const [note, setNote] = useState('');

  if (complaint.mergedInto) {
    return <p className="text-sm text-muted">Merged complaints follow their primary complaint ({complaint.mergedIntoComplaintId}).</p>;
  }

  const submit = async (event) => {
    event.preventDefault();
    const ok = await action.run('status', () => complaintApi.updateStatus(complaint.id, { status, note: note.trim() || undefined }));
    if (ok) setNote('');
  };

  const needsDepartment = status === 'assigned' && !complaint.department;
  return (
    <form onSubmit={submit} className="space-y-3">
      <Select label="Move to" value={status} onChange={(e) => setStatus(e.target.value)}>
        {options.map((code) => (
          <option key={code} value={code}>
            {labels.status(code)}
          </option>
        ))}
      </Select>
      <TextArea label="Note to citizen" optional rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
      {needsDepartment && <p className="text-[13px] text-p2">Assign a department first.</p>}
      <Button type="submit" className="w-full" loading={action.busy === 'status'} disabled={!status || needsDepartment}>
        Update status
      </Button>
    </form>
  );
}

function DepartmentForm({ complaint, action }) {
  const labels = useLabels();
  const [department, setDepartment] = useState(complaint.department ?? DEPARTMENT_CODES[0]);
  const unchanged = department === complaint.department;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        action.run('department', () => complaintApi.assignDepartment(complaint.id, { department }));
      }}
      className="space-y-3"
    >
      <Select label="Department" value={department} onChange={(e) => setDepartment(e.target.value)}>
        {DEPARTMENT_CODES.map((code) => (
          <option key={code} value={code}>
            {labels.department(code)}
          </option>
        ))}
      </Select>
      <p className="text-xs text-muted">
        {complaint.departmentSource === 'admin' ? 'Set by an administrator.' : 'Suggested by the AI engine.'}
      </p>
      <Button type="submit" variant="secondary" className="w-full" loading={action.busy === 'department'} disabled={unchanged}>
        {complaint.department ? 'Reassign department' : 'Assign department'}
      </Button>
    </form>
  );
}

/** Text messages sent about this complaint (citizen updates and admin alerts). */
function ComplaintSmsPanel({ complaintId, version }) {
  // `version` changes after status/department/merge actions, so the list refetches with the new message.
  const { data, error, loading, reload } = useAsync(
    () => adminApi.smsLog({ complaint: complaintId, limit: 20 }),
    [complaintId, version],
  );
  // Delivery finishes in the background; refresh once while anything is still being sent.
  const pending = data?.items.some((m) => m.status === 'queued');
  useEffect(() => {
    if (!pending) return undefined;
    const timer = setTimeout(reload, 1500);
    return () => clearTimeout(timer);
  }, [pending, reload]);
  return (
    <Panel title="Text messages" description="SMS sent about this complaint." bodyClassName="">
      {loading && !data && <LoadingBlock className="py-6" />}
      {error && <ErrorState error={error} onRetry={reload} className="py-6" />}
      {data && data.items.length === 0 && (
        <p className="px-5 py-4 text-sm text-muted">None sent. The citizen has not opted in to text messages, or SMS is turned off.</p>
      )}
      {data && data.items.length > 0 && <SmsMessageList items={data.items} />}
    </Panel>
  );
}

function RelatedPanel({ complaint, related, action }) {
  const labels = useLabels();
  const referenced = new Map(complaint.duplicateReferences.map((ref) => [ref.id, ref]));
  const canDecide = complaint.duplicateStatus === 'suspected' && !complaint.mergedInto;

  return (
    <Panel
      title="Related complaints"
      description="Possible duplicates are never discarded automatically. Merge to handle them together, or keep them separate."
      bodyClassName=""
      actions={
        canDecide && (
          <Button size="sm" variant="secondary" loading={action.busy === 'retain'} onClick={() => action.run('retain', () => complaintApi.retain(complaint.id))}>
            Keep as separate
          </Button>
        )
      }
    >
      {complaint.duplicateStatus !== 'none' && (
        <p className="border-b border-line px-5 py-2.5 text-[13px] text-ink-soft">
          Duplicate review: <span className="font-medium">{{ suspected: 'pending decision', merged: `merged into ${complaint.mergedIntoComplaintId}`, retained: 'kept as separate' }[complaint.duplicateStatus]}</span>
        </p>
      )}
      {related.length === 0 ? (
        <p className="px-5 py-6 text-sm text-muted">No related complaints.</p>
      ) : (
        <ul className="divide-y divide-line">
          {related.map((other) => {
            const ref = referenced.get(other.id);
            let relation = 'Linked report';
            if (ref) relation = `Similar earlier report · ${Math.round(ref.score * 100)}% · ${ref.reasons.map((r) => REASON_LABELS[r]).join(', ')}`;
            else if (other.mergedIntoComplaintId === complaint.complaintId) relation = 'Merged into this complaint';
            else if (other.id === complaint.mergedInto) relation = 'Primary complaint';
            return (
              <li key={other.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm">
                    <Link to={`/admin/complaints/${other.id}`} className="font-mono font-medium hover:text-brand-700">
                      {other.complaintId}
                    </Link>
                    <StatusBadge status={other.status} />
                    <PriorityBadge priority={other.priority} compact />
                    {other.isDemo && <DemoBadge />}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted" title={other.description}>
                    {labels.category(other.category)} · {other.locality} · {other.description}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-soft">{relation}</p>
                </div>
                {canDecide && ref && !other.mergedIntoComplaintId && (
                  <Button
                    size="sm"
                    icon={GitMerge}
                    loading={action.busy === `merge-${other.id}`}
                    onClick={() => action.run(`merge-${other.id}`, () => complaintApi.merge(complaint.id, other.id))}
                  >
                    Merge into this
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

export default function AdminComplaintDetail() {
  const { id } = useParams();
  const labels = useLabels();
  const errorMessage = useErrorMessage();
  const { data, error, loading, reload, setData } = useAsync(() => complaintApi.get(id), [id]);
  const action = useAction((result) => setData(result));

  if (loading && !data) return <LoadingBlock className="py-32" />;
  if (error) return <ErrorState error={error} onRetry={reload} className="py-32" />;
  const { complaint, related } = data;

  return (
    <div className="space-y-5">
      <Link to="/admin/complaints" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> Complaints
      </Link>

      <div className="flex flex-wrap items-center gap-2">
        <h1 className="font-mono text-2xl font-semibold tracking-tight">{complaint.complaintId}</h1>
        <StatusBadge status={complaint.status} />
        <PriorityBadge priority={complaint.priority} />
        <EscalationBadge escalation={complaint.escalation} />
        {complaint.duplicateStatus === 'suspected' && (
          <Tag tone="warn">
            <CopyCheck className="mr-1 size-3.5" aria-hidden /> Possible duplicate
          </Tag>
        )}
        {complaint.inputMode === 'voice' && (
          <Tag>
            <Mic className="mr-1 size-3.5" aria-hidden /> Voice
          </Tag>
        )}
        {complaint.isDemo && <DemoBadge />}
      </div>

      {action.error && <InlineAlert>{errorMessage(action.error)}</InlineAlert>}
      {complaint.escalation?.escalated && (
        <InlineAlert tone="error" icon={Clock}>
          Unresolved for {formatHours(complaint.escalation.hoursOpen)}, which is {complaint.escalation.overdueByHours} h past the{' '}
          {complaint.escalation.thresholdHours} h limit for {complaint.priority}. This is an internal dashboard flag; no external
          authority has been notified.
        </InlineAlert>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          <Panel title="AI analysis" description="Explainable classification, extracted details and priority scoring.">
            <AnalysisPanel source={complaint} />
          </Panel>
          <RelatedPanel complaint={complaint} related={related} action={action} />
        </div>

        <div className="space-y-5">
          <Panel title="Update status">
            <StatusForm key={complaint.status} complaint={complaint} action={action} />
          </Panel>
          <Panel title="Department">
            <DepartmentForm key={complaint.department ?? 'none'} complaint={complaint} action={action} />
          </Panel>
          <Panel title="Details" bodyClassName="px-5 py-2">
            <DetailList
              items={[
                {
                  label: 'Citizen',
                  value: complaint.citizen ? (
                    <>
                      {complaint.citizen.name}
                      <span className="block truncate text-xs text-muted">{complaint.citizen.email}</span>
                    </>
                  ) : (
                    '—'
                  ),
                },
                { label: 'Submitted', value: formatDate(complaint.createdAt, 'en', { withTime: true }) },
                { label: 'Locality', value: complaint.locality },
                { label: 'Landmark', value: complaint.landmark ?? '—' },
                { label: 'Language', value: labels.language(complaint.originalLanguage) },
                complaint.resolvedAt && { label: 'Resolved', value: formatDate(complaint.resolvedAt, 'en', { withTime: true }) },
              ]}
            />
          </Panel>
          {complaint.imageUrl && (
            <Panel title="Photo" bodyClassName="p-3">
              <a href={assetUrl(complaint.imageUrl)} target="_blank" rel="noreferrer">
                <img src={assetUrl(complaint.imageUrl)} alt="Citizen photo of the issue" className="max-h-72 w-full rounded-lg object-cover" />
              </a>
            </Panel>
          )}
          <Panel title="Location" bodyClassName="p-3">
            {complaint.coordinates ? (
              <>
                <LocationMap coordinates={complaint.coordinates} priority={complaint.priority} demo={complaint.isDemo} />
                <p className="mt-2 text-xs text-muted">
                  {complaint.coordinates.lat.toFixed(5)}, {complaint.coordinates.lng.toFixed(5)}
                  {complaint.isDemo && ' · approximate demo location'}
                </p>
              </>
            ) : (
              <p className="px-2 py-3 text-sm text-muted">The citizen did not pin an exact location.</p>
            )}
          </Panel>
          <Panel title="Status history">
            <StatusTimeline history={complaint.statusHistory} />
          </Panel>
          <ComplaintSmsPanel
            complaintId={complaint.id}
            version={`${complaint.statusHistory.length}-${complaint.department}-${complaint.duplicateStatus}`}
          />
        </div>
      </div>
    </div>
  );
}
