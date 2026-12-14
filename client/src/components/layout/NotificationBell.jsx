import { Bell } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { notificationApi } from '../../api/endpoints.js';
import { useLabels } from '../../context/MetaContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useI18n } from '../../i18n/LanguageContext.jsx';
import { relativeTime } from '../../utils/format.js';

const POLL_MS = 60000;

export function useNotificationText() {
  const { t } = useI18n();
  const labels = useLabels();
  return (n) =>
    t(`notifications.${n.type}`, {
      id: n.complaintId,
      status: labels.status(n.status),
      department: labels.department(n.department),
      note: n.note ?? '',
    });
}

export function NotificationBell() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const { data, reload, setData } = useAsync(() => notificationApi.list(), []);
  const describe = useNotificationText();

  useEffect(() => {
    const timer = setInterval(reload, POLL_MS);
    return () => clearInterval(timer);
  }, [reload]);

  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const markAllRead = async () => {
    await notificationApi.markAllRead();
    setData((prev) => prev && { unread: 0, items: prev.items.map((n) => ({ ...n, read: true })) });
  };

  const unread = data?.unread ?? 0;
  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={t('nav.notifications')}
        className="relative flex size-9 items-center justify-center rounded-lg text-ink-soft hover:bg-black/[0.04]"
      >
        <Bell className="size-[18px]" aria-hidden />
        {unread > 0 && (
          <span className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full bg-p1 px-1 text-[10px] leading-4 font-semibold text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line bg-surface shadow-lg">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <span className="text-sm font-semibold">{t('nav.notifications')}</span>
            {unread > 0 && (
              <button type="button" onClick={markAllRead} className="text-xs font-medium text-brand-700 hover:underline">
                {t('nav.markAllRead')}
              </button>
            )}
          </div>
          <ul className="max-h-96 divide-y divide-line overflow-y-auto">
            {(data?.items ?? []).length === 0 && <li className="px-4 py-6 text-center text-sm text-muted">{t('nav.noNotifications')}</li>}
            {(data?.items ?? []).map((n) => (
              <li key={n.id}>
                <Link
                  to={`/citizen/complaints/${n.complaintId}`}
                  onClick={() => setOpen(false)}
                  className="flex gap-2.5 px-4 py-3 text-sm hover:bg-canvas"
                >
                  <span className={`mt-1.5 size-1.5 shrink-0 rounded-full ${n.read ? 'bg-transparent' : 'bg-brand-600'}`} aria-hidden />
                  <span>
                    <span className="text-ink">{describe(n)}</span>
                    <span className="mt-0.5 block text-xs text-muted">{relativeTime(n.createdAt, t)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
