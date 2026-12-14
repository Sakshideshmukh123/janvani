import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { parseApiError } from '../../api/client.js';
import { complaintApi } from '../../api/endpoints.js';
import { PageContainer } from '../../components/layout/SiteLayout.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { TextInput } from '../../components/ui/Field.jsx';
import { PageHeader } from '../../components/ui/Layout.jsx';
import { InlineAlert, LoadingBlock, useErrorMessage } from '../../components/ui/States.jsx';
import { useI18n } from '../../i18n/LanguageContext.jsx';
import { COMPLAINT_ID_PATTERN } from '../../utils/format.js';
import { ComplaintStatusView } from './ComplaintStatusPage.jsx';

export default function TrackComplaint() {
  const { t } = useI18n();
  const errorMessage = useErrorMessage();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('id') ?? '');
  const [state, setState] = useState({ loading: false, complaint: null, error: null, notFound: false });
  const [validation, setValidation] = useState(null);

  const search = async (event) => {
    event?.preventDefault();
    const id = query.trim().toUpperCase();
    if (!COMPLAINT_ID_PATTERN.test(id)) {
      setValidation(t('track.invalid'));
      return;
    }
    setValidation(null);
    setParams({ id });
    setState({ loading: true, complaint: null, error: null, notFound: false });
    try {
      const { complaint } = await complaintApi.track(id);
      setState({ loading: false, complaint, error: null, notFound: false });
    } catch (error) {
      const notFound = parseApiError(error).status === 404;
      setState({ loading: false, complaint: null, error: notFound ? null : error, notFound });
    }
  };

  // Opened with ?id=... (e.g. from the dashboard): search immediately.
  useEffect(() => {
    if (params.get('id')) search();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <PageContainer>
      <div className="max-w-xl">
        <PageHeader title={t('track.title')} subtitle={t('track.subtitle')} />
        <form onSubmit={search} className="flex items-start gap-2" noValidate>
          <TextInput
            className="flex-1"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('track.placeholder')}
            aria-label={t('track.title')}
            error={validation}
            autoComplete="off"
            spellCheck={false}
          />
          <Button type="submit" icon={Search} loading={state.loading}>
            {t('track.button')}
          </Button>
        </form>
      </div>
      <div className="mt-8">
        {state.loading && <LoadingBlock />}
        {state.notFound && <InlineAlert tone="warn">{t('track.notFound')}</InlineAlert>}
        {state.error && <InlineAlert>{errorMessage(state.error)}</InlineAlert>}
        {state.complaint && <ComplaintStatusView complaint={state.complaint} />}
      </div>
    </PageContainer>
  );
}
