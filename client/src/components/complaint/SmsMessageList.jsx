import { Link } from 'react-router';
import { Tag } from '../ui/Badges.jsx';
import { formatDate } from '../../utils/format.js';

const STATUS = {
  sent: { label: 'Sent', tone: 'brand' },
  simulated: { label: 'Simulated – not delivered', tone: 'neutral' },
  queued: { label: 'Sending…', tone: 'neutral' },
  failed: { label: 'Failed', tone: 'danger' },
};

const TYPE_LABELS = {
  submitted: 'Receipt',
  status_changed: 'Status update',
  department_assigned: 'Department assigned',
  merged: 'Merged',
  admin_new_complaint: 'New-complaint alert',
  test: 'Test message',
};

export function SmsStatusTag({ status }) {
  const { label, tone } = STATUS[status] ?? STATUS.queued;
  return <Tag tone={tone}>{label}</Tag>;
}

/** Delivery-log entries (admin console). Numbers arrive masked from the API. */
export function SmsMessageList({ items, showComplaint = false }) {
  return (
    <ul className="divide-y divide-line">
      {items.map((m) => (
        <li key={m.id} className="px-5 py-3 text-sm">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <SmsStatusTag status={m.status} />
            <span className="font-medium text-ink">{TYPE_LABELS[m.type] ?? m.type}</span>
            <span className="text-muted">
              to {m.recipientRole} <span className="font-mono text-xs">{m.to}</span>
            </span>
            {showComplaint && m.complaintId && m.complaint && (
              <Link to={`/admin/complaints/${m.complaint}`} className="font-mono text-xs text-brand-700 hover:underline">
                {m.complaintId}
              </Link>
            )}
            <span className="ml-auto text-xs text-muted">{formatDate(m.createdAt, 'en', { withTime: true })}</span>
          </div>
          <p className="mt-1.5 break-words whitespace-pre-line text-ink-soft" lang={m.language}>
            {m.body}
          </p>
          {m.error && <p className="mt-1 text-[13px] text-p1">{m.error}</p>}
        </li>
      ))}
    </ul>
  );
}
