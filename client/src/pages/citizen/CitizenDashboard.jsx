import { Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { complaintApi, notificationApi } from '../../api/endpoints.js';
import { CitizenComplaintList } from '../../components/complaint/CitizenComplaintList.jsx';
import { useNotificationText } from '../../components/layout/NotificationBell.jsx';
import { PageContainer } from '../../components/layout/SiteLayout.jsx';
import { SmsSettings } from '../../components/layout/SmsSettings.jsx';
import { Button, ButtonLink } from '../../components/ui/Button.jsx';
import { PageHeader, Panel } from '../../components/ui/Layout.jsx';
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useI18n } from '../../i18n/LanguageContext.jsx';
import { relativeTime } from '../../utils/format.js';

const OPEN = ['submitted', 'under_review', 'assigned', 'in_progress'];

export default function CitizenDashboard() {
  const { t } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const describe = useNotificationText();
  const [trackId, setTrackId] = useState('');

  // A citizen has few complaints; one request covers both the list and the counts.
  const complaints = useAsync(() => complaintApi.list({ page: 1, limit: 100 }), []);
  const notifications = useAsync(() => notificationApi.list(), []);

  const items = complaints.data?.items ?? [];
  const stats = [
    [t('citizen.statTotal'), complaints.data?.total ?? 0],
    [t('citizen.statOpen'), items.filter((c) => OPEN.includes(c.status)).length],
    [t('citizen.statResolved'), items.filter((c) => c.status === 'resolved').length],
  ];

  return (
    <PageContainer>
      <PageHeader
        title={t('citizen.greeting', { name: user.name.split(' ')[0] })}
        subtitle={t('citizen.subtitle')}
        actions={
          <ButtonLink to="/citizen/report" icon={Plus}>
            {t('nav.report')}
          </ButtonLink>
        }
      />

      <div className="mb-6 grid grid-cols-3 divide-x divide-line rounded-xl border border-line bg-surface">
        {stats.map(([label, value]) => (
          <div key={label} className="px-4 py-4 sm:px-6">
            <p className="text-2xl font-semibold tabular-nums">{complaints.loading && !complaints.data ? '–' : value}</p>
            <p className="mt-0.5 text-[13px] text-muted">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel
          title={t('citizen.recent')}
          bodyClassName=""
          actions={
            items.length > 0 && (
              <Link to="/citizen/complaints" className="text-sm font-medium text-brand-700 hover:underline">
                {t('common.viewAll')}
              </Link>
            )
          }
        >
          {complaints.loading && !complaints.data && <LoadingBlock />}
          {complaints.error && <ErrorState error={complaints.error} onRetry={complaints.reload} />}
          {complaints.data && items.length === 0 && (
            <EmptyState
              title={t('citizen.noComplaints')}
              action={<ButtonLink to="/citizen/report">{t('citizen.reportFirst')}</ButtonLink>}
            />
          )}
          {items.length > 0 && <CitizenComplaintList items={items.slice(0, 5)} />}
        </Panel>

        <div className="space-y-5">
          <Panel title={t('citizen.haveId')}>
            <form
              className="flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (trackId.trim()) navigate(`/citizen/track?id=${encodeURIComponent(trackId.trim())}`);
              }}
            >
              <input
                value={trackId}
                onChange={(event) => setTrackId(event.target.value)}
                placeholder={t('track.placeholder')}
                aria-label={t('track.title')}
                className="h-9 min-w-0 flex-1 rounded-lg border border-line-strong px-3 font-mono text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/25 focus:outline-none"
              />
              <Button type="submit" size="sm" variant="secondary" icon={Search}>
                {t('track.button')}
              </Button>
            </form>
          </Panel>
          <Panel title={t('citizen.updates')} bodyClassName="">
            {notifications.loading && !notifications.data && <LoadingBlock className="py-8" />}
            {notifications.data?.items.length === 0 && <p className="px-5 py-6 text-sm text-muted">{t('nav.noNotifications')}</p>}
            <ul className="divide-y divide-line">
              {(notifications.data?.items ?? []).slice(0, 6).map((n) => (
                <li key={n.id}>
                  <Link to={`/citizen/complaints/${n.complaintId}`} className="block px-5 py-3 text-sm hover:bg-canvas">
                    <span className="text-ink">{describe(n)}</span>
                    <span className="mt-0.5 block text-xs text-muted">{relativeTime(n.createdAt, t)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
          <SmsSettings />
        </div>
      </div>
    </PageContainer>
  );
}
