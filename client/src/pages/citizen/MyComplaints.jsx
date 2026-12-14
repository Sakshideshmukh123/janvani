import { Plus } from 'lucide-react';
import { useState } from 'react';
import { complaintApi } from '../../api/endpoints.js';
import { CitizenComplaintList } from '../../components/complaint/CitizenComplaintList.jsx';
import { PageContainer } from '../../components/layout/SiteLayout.jsx';
import { ButtonLink } from '../../components/ui/Button.jsx';
import { FilterSelect } from '../../components/ui/Field.jsx';
import { PageHeader, Pagination, Panel } from '../../components/ui/Layout.jsx';
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useI18n } from '../../i18n/LanguageContext.jsx';

const STATUSES = ['submitted', 'under_review', 'assigned', 'in_progress', 'resolved', 'rejected'];

export default function MyComplaints() {
  const { t } = useI18n();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useAsync(
    () => complaintApi.list({ page, limit: 10, status: status || undefined }),
    [page, status],
  );

  return (
    <PageContainer>
      <PageHeader
        title={t('myComplaints.title')}
        subtitle={t('myComplaints.subtitle')}
        actions={
          <ButtonLink to="/citizen/report" icon={Plus}>
            {t('nav.report')}
          </ButtonLink>
        }
      />
      <Panel
        bodyClassName=""
        actions={
          <FilterSelect
            label={t('myComplaints.colStatus')}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">{t('myComplaints.allStatuses')}</option>
            {STATUSES.map((code) => (
              <option key={code} value={code}>
                {t(`status.${code}`)}
              </option>
            ))}
          </FilterSelect>
        }
      >
        {loading && !data && <LoadingBlock />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {data && data.items.length === 0 && (
          <EmptyState title={status ? t('myComplaints.empty') : t('citizen.noComplaints')} />
        )}
        {data && data.items.length > 0 && (
          <div className={loading ? 'opacity-60' : ''}>
            <CitizenComplaintList items={data.items} />
          </div>
        )}
        {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}
      </Panel>
    </PageContainer>
  );
}
