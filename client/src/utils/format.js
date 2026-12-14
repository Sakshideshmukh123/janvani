const LOCALES = { en: 'en-IN', mr: 'mr-IN', hi: 'hi-IN' };

export function formatDate(value, lang = 'en', { withTime = false } = {}) {
  if (!value) return '—';
  const options = { day: 'numeric', month: 'short', year: 'numeric' };
  if (withTime) Object.assign(options, { hour: 'numeric', minute: '2-digit' });
  // Latin digits keep IDs, dates and numbers consistent across languages.
  return new Intl.DateTimeFormat(`${LOCALES[lang] ?? 'en-IN'}-u-nu-latn`, options).format(new Date(value));
}

export function relativeTime(value, t) {
  const minutes = Math.floor((Date.now() - new Date(value).getTime()) / 60000);
  if (minutes < 1) return t('time.justNow');
  if (minutes < 60) return t('time.minutes', { n: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return t('time.hours', { n: hours });
  return t('time.days', { n: Math.floor(hours / 24) });
}

/** Days -> "3 days" / "2 आठवडे" using the active dictionary's unit names. */
export function formatDuration(days, t) {
  if (!Number.isFinite(days)) return null;
  let unit = 'day';
  let qty = Math.round(days);
  if (days < 1) {
    unit = 'hour';
    qty = Math.max(1, Math.round(days * 24));
  } else if (days >= 30 && days % 30 === 0) {
    unit = 'month';
    qty = days / 30;
  } else if (days >= 7 && days % 7 === 0) {
    unit = 'week';
    qty = days / 7;
  }
  const [singular, plural] = t(`units.${unit}`);
  return `${qty} ${qty === 1 ? singular : plural}`;
}

export function formatHours(hours) {
  if (hours == null) return '—';
  if (hours < 48) return `${hours} h`;
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  return rest ? `${days} d ${rest} h` : `${days} d`;
}

export const COMPLAINT_ID_PATTERN = /^CS-\d{4}-\d{5}$/i;
