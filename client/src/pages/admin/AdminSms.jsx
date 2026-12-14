import { Send } from 'lucide-react';
import { useState } from 'react';
import { adminApi } from '../../api/endpoints.js';
import { SmsMessageList } from '../../components/complaint/SmsMessageList.jsx';
import { SmsSettings } from '../../components/layout/SmsSettings.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { FilterSelect } from '../../components/ui/Field.jsx';
import { DetailList, PageHeader, Pagination, Panel } from '../../components/ui/Layout.jsx';
import { EmptyState, ErrorState, InlineAlert, LoadingBlock, useErrorMessage } from '../../components/ui/States.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';

const PROVIDER_TEXT = {
  twilio: 'Twilio – messages are delivered to phones.',
  console: 'Console (development) – messages are written to the server log and NOT delivered.',
  none: 'Off – no text messages are sent.',
};

const ADMIN_NOTIFY_TEXT = {
  all: 'Every new complaint',
  p2: 'New P1 and P2 complaints',
  p1: 'New P1 complaints only',
  none: 'No admin alerts',
};

export default function AdminSms() {
  const { user } = useAuth();
  const errorMessage = useErrorMessage();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [testResult, setTestResult] = useState(null);
  const [sending, setSending] = useState(false);

  const config = useAsync(() => adminApi.smsStatus(), []);
  const log = useAsync(() => adminApi.smsLog({ page, limit: 20, status }), [page, status]);

  const sendTest = async () => {
    setSending(true);
    setTestResult(null);
    try {
      const res = await adminApi.sendTestSms();
      setTestResult({ tone: 'info', text: res.message });
      // Delivery runs in the background; give it a moment before refreshing the log.
      setTimeout(log.reload, 1500);
    } catch (err) {
      setTestResult({ tone: 'error', text: errorMessage(err) });
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="SMS alerts"
        subtitle="Text messages to citizens (in their preferred language) and new-complaint alerts to administrators."
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Panel
          title="Delivery log"
          description="Every message CivicSense has tried to send, newest first. Numbers are masked."
          bodyClassName=""
          actions={
            <FilterSelect
              label="Status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              <option value="sent">Sent</option>
              <option value="simulated">Simulated</option>
              <option value="failed">Failed</option>
              <option value="queued">Sending</option>
            </FilterSelect>
          }
        >
          {log.loading && !log.data && <LoadingBlock />}
          {log.error && <ErrorState error={log.error} onRetry={log.reload} />}
          {log.data && log.data.items.length === 0 && (
            <EmptyState title="No text messages yet.">
              Messages appear here once opted-in citizens or administrators are notified.
            </EmptyState>
          )}
          {log.data && log.data.items.length > 0 && <SmsMessageList items={log.data.items} showComplaint />}
          <Pagination page={log.data?.page} pages={log.data?.pages} onChange={setPage} />
        </Panel>

        <div className="space-y-5">
          <SmsSettings
            description="Get a text when a new complaint is filed. Alerts go to every opted-in administrator."
            optInLabel="Text me when new complaints arrive"
            onSaved={config.reload}
          />

          <Panel title="Configuration" bodyClassName="px-5 py-2">
            {config.loading && <LoadingBlock className="py-6" />}
            {config.error && <ErrorState error={config.error} onRetry={config.reload} className="py-6" />}
            {config.data && (
              <DetailList
                items={[
                  { label: 'Provider', value: PROVIDER_TEXT[config.data.provider] },
                  { label: 'Admin alerts for', value: ADMIN_NOTIFY_TEXT[config.data.adminNotify] },
                  { label: 'Citizens opted in', value: config.data.optedIn.citizen },
                  { label: 'Admins opted in', value: config.data.optedIn.admin },
                ]}
              />
            )}
            <p className="pb-3 text-[13px] text-muted">Set by SMS_PROVIDER and SMS_ADMIN_NOTIFY on the server.</p>
          </Panel>

          <Panel title="Test message" description="Sends a short test text to your own saved number.">
            <div className="space-y-3">
              {testResult && <InlineAlert tone={testResult.tone}>{testResult.text}</InlineAlert>}
              <Button
                variant="secondary"
                size="sm"
                icon={Send}
                loading={sending}
                disabled={!user.phone || config.data?.provider === 'none'}
                onClick={sendTest}
              >
                Send test SMS
              </Button>
              {!user.phone && <p className="text-[13px] text-muted">Save your mobile number above first.</p>}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
