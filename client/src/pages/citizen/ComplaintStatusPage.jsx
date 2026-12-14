import { ArrowLeft, Clock, GitMerge } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { Link, useParams } from 'react-router';
import { assetUrl } from '../../api/client.js';
import { complaintApi } from '../../api/endpoints.js';
import { PageContainer } from '../../components/layout/SiteLayout.jsx';
import { AnalysisPanel } from '../../components/complaint/AnalysisPanel.jsx';
import { StatusTimeline } from '../../components/complaint/StatusTimeline.jsx';
import { DemoBadge, PriorityBadge, StatusBadge } from '../../components/ui/Badges.jsx';
import { DetailList, Panel } from '../../components/ui/Layout.jsx';
import { ErrorState, InlineAlert, LoadingBlock } from '../../components/ui/States.jsx';
import { useLabels } from '../../context/MetaContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useI18n } from '../../i18n/LanguageContext.jsx';
import { formatDate } from '../../utils/format.js';
import { useExpectedResolution } from './ReceiptPage.jsx';

const LocationMap = lazy(() => import('../../components/complaint/LocationMap.jsx').then((m) => ({ default: m.LocationMap })));

export function ComplaintStatusView({ complaint }) {
  const { t, lang } = useI18n();
  const labels = useLabels();
  const expectedText = useExpectedResolution();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="font-mono text-xl font-semibold tracking-tight sm:text-2xl">{complaint.complaintId}</h1>
        <StatusBadge status={complaint.status} />
        <PriorityBadge priority={complaint.priority} />
        {complaint.isDemo && <DemoBadge />}
      </div>

      {complaint.mergedIntoComplaintId && (
        <InlineAlert tone="info" icon={GitMerge}>
          {t('duplicate.merged', { id: complaint.mergedIntoComplaintId })}
        </InlineAlert>
      )}
      {complaint.escalation?.escalated && (
        <InlineAlert tone="warn" icon={Clock}>
          {t('track.delayed')}
        </InlineAlert>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Panel title={t('analysis.title')}>
          <AnalysisPanel source={complaint} />
        </Panel>
        <div className="space-y-5">
          <Panel title={t('track.timeline')}>
            <StatusTimeline history={complaint.statusHistory} />
          </Panel>
          <Panel title={t('track.details')} bodyClassName="px-5 py-2">
            <DetailList
              items={[
                { label: t('receipt.submittedOn'), value: formatDate(complaint.createdAt, lang) },
                { label: t('analysis.department'), value: labels.department(complaint.department) },
                { label: t('receipt.expected'), value: expectedText(complaint.expectedResolution) },
              ]}
            />
            <p className="pb-2 text-xs text-muted">{t('receipt.expectedNote')}</p>
          </Panel>
          {complaint.imageUrl && (
            <Panel title={t('track.photo')} bodyClassName="p-3">
              <a href={assetUrl(complaint.imageUrl)} target="_blank" rel="noreferrer">
                <img src={assetUrl(complaint.imageUrl)} alt="" className="max-h-64 w-full rounded-lg object-cover" />
              </a>
            </Panel>
          )}
          {complaint.coordinates && (
            <Panel title={t('track.location')} bodyClassName="p-3">
              <Suspense fallback={<LoadingBlock className="py-16" />}>
                <LocationMap coordinates={complaint.coordinates} priority={complaint.priority} demo={complaint.isDemo} />
              </Suspense>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ComplaintStatusPage() {
  const { complaintId } = useParams();
  const { t } = useI18n();
  const { data, error, loading, reload } = useAsync(() => complaintApi.track(complaintId), [complaintId]);

  return (
    <PageContainer>
      <Link to="/citizen/complaints" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden />
        {t('nav.myComplaints')}
      </Link>
      {loading && !data && <LoadingBlock />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && <ComplaintStatusView complaint={data.complaint} />}
    </PageContainer>
  );
}
