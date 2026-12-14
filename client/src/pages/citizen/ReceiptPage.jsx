import { Check, CheckCircle2, Copy, Printer } from 'lucide-react';
import { useState } from 'react';
import { useLocation, useParams } from 'react-router';
import { complaintApi } from '../../api/endpoints.js';
import { PageContainer } from '../../components/layout/SiteLayout.jsx';
import { PriorityBadge, StatusBadge } from '../../components/ui/Badges.jsx';
import { Button, ButtonLink } from '../../components/ui/Button.jsx';
import { DetailList } from '../../components/ui/Layout.jsx';
import { ErrorState, LoadingBlock } from '../../components/ui/States.jsx';
import { useLabels } from '../../context/MetaContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useI18n } from '../../i18n/LanguageContext.jsx';
import { formatDate } from '../../utils/format.js';

export function useExpectedResolution() {
  const { t } = useI18n();
  return (expected) => (expected ? t(`receipt.${expected.unit}`, { min: expected.min, max: expected.max }) : '—');
}

export default function ReceiptPage() {
  const { complaintId } = useParams();
  const { state } = useLocation();
  const { t, lang } = useI18n();
  const labels = useLabels();
  const expectedText = useExpectedResolution();
  const [copied, setCopied] = useState(false);
  const preloaded = state?.complaint?.complaintId === complaintId ? state.complaint : null;
  const { data, error, loading, reload } = useAsync(
    () => (preloaded ? Promise.resolve({ complaint: preloaded }) : complaintApi.track(complaintId)),
    [complaintId],
  );

  if (loading) return <LoadingBlock className="py-32" />;
  if (error) return <ErrorState error={error} onRetry={reload} className="py-32" />;
  const complaint = data.complaint;

  const copyId = async () => {
    await navigator.clipboard?.writeText(complaint.complaintId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <PageContainer narrow>
      <div className="rounded-xl border border-line bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <div className="border-b border-line px-6 py-6 text-center sm:px-8">
          <CheckCircle2 className="mx-auto size-9 text-p3" aria-hidden />
          <h1 className="mt-3 text-xl font-semibold">{t('receipt.title')}</h1>
          <p className="mt-1 text-sm text-muted">{t('receipt.subtitle')}</p>
          <div className="mt-5">
            <p className="text-xs tracking-wide text-muted uppercase">{t('receipt.complaintId')}</p>
            <div className="mt-1 flex items-center justify-center gap-2">
              <span className="font-mono text-2xl font-semibold tracking-tight">{complaint.complaintId}</span>
              <button
                type="button"
                onClick={copyId}
                className="no-print rounded-md p-1.5 text-muted hover:bg-canvas"
                aria-label={t('common.copy')}
                title={copied ? t('common.copied') : t('common.copy')}
              >
                {copied ? <Check className="size-4 text-p3" /> : <Copy className="size-4" />}
              </button>
            </div>
          </div>
        </div>
        <div className="px-6 py-4 sm:px-8">
          <DetailList
            items={[
              { label: t('receipt.submittedOn'), value: formatDate(complaint.createdAt, lang, { withTime: true }) },
              { label: t('receipt.status'), value: <StatusBadge status={complaint.status} /> },
              { label: t('analysis.department'), value: labels.department(complaint.department) },
              { label: t('analysis.category'), value: labels.category(complaint.category) },
              { label: t('analysis.priority'), value: <PriorityBadge priority={complaint.priority} /> },
              {
                label: t('receipt.expected'),
                value: (
                  <>
                    {expectedText(complaint.expectedResolution)}
                    <span className="mt-0.5 block text-xs text-muted">{t('receipt.expectedNote')}</span>
                  </>
                ),
              },
              { label: t('analysis.locality'), value: [complaint.locality, complaint.landmark].filter(Boolean).join(' · ') },
            ]}
          />
          <div className="mt-4 rounded-lg bg-canvas px-4 py-3">
            <p className="text-xs font-medium tracking-wide text-muted uppercase">{t('receipt.description')}</p>
            <p className="mt-1 text-sm whitespace-pre-wrap">{complaint.description}</p>
            {complaint.translatedSummary?.[lang] && (
              <p className="mt-2 border-t border-line pt-2 text-[13px] text-muted">{complaint.translatedSummary[lang]}</p>
            )}
          </div>
        </div>
      </div>
      <div className="no-print mt-5 flex flex-wrap justify-center gap-3">
        <ButtonLink to={`/citizen/complaints/${complaint.complaintId}`}>{t('receipt.track')}</ButtonLink>
        <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
          {t('receipt.print')}
        </Button>
        <ButtonLink to="/citizen/report" variant="ghost">
          {t('receipt.another')}
        </ButtonLink>
      </div>
    </PageContainer>
  );
}
