import { LOCALITIES } from '../../config/localities.js';
import { localityKey } from '../../utils/text.js';
import { getCategory } from './taxonomy.js';

const UNITS = {
  en: { hour: ['hour', 'hours'], day: ['day', 'days'], week: ['week', 'weeks'], month: ['month', 'months'] },
  mr: { hour: ['तास', 'तास'], day: ['दिवस', 'दिवस'], week: ['आठवडा', 'आठवडे'], month: ['महिना', 'महिने'] },
  hi: { hour: ['घंटा', 'घंटे'], day: ['दिन', 'दिन'], week: ['हफ्ता', 'हफ्ते'], month: ['महीना', 'महीने'] },
};

const LABELS = {
  en: { landmark: 'Landmark', duration: 'Duration', near: (l) => `near ${l}` },
  mr: { landmark: 'खूण', duration: 'कालावधी', near: (l) => `${l} जवळ` },
  hi: { landmark: 'पहचान स्थल', duration: 'अवधि', near: (l) => `${l} के पास` },
};

export function formatDuration(days, lang) {
  if (!Number.isFinite(days)) return null;
  const [unit, qty] =
    days < 1 ? ['hour', Math.max(1, Math.round(days * 24))]
    : days >= 30 && days % 30 === 0 ? ['month', days / 30]
    : days >= 7 && days % 7 === 0 ? ['week', days / 7]
    : ['day', Math.round(days)];
  const [singular, plural] = UNITS[lang][unit];
  return `${qty} ${qty === 1 ? singular : plural}`;
}

function localityIn(lang, locality) {
  if (lang === 'en' || !locality) return locality;
  const known = LOCALITIES.find((l) => localityKey(l.name) === localityKey(locality));
  return known?.aliases[0] ?? locality;
}

/**
 * Template summary used when the LLM is unavailable. It only restates extracted facts,
 * so it can never introduce information that was not in the complaint.
 */
export function buildTemplateSummary({ categoryCode, locality, landmark, landmarkFromText, durationDays }) {
  const category = getCategory(categoryCode);
  const summary = {};
  for (const lang of ['en', 'mr', 'hi']) {
    const labels = LABELS[lang];
    const parts = [`${category.label[lang]} — ${localityIn(lang, locality)}.`];
    if (landmark) parts.push(`${labels.landmark}: ${landmarkFromText ? landmark : labels.near(landmark)}.`);
    const duration = formatDuration(durationDays, lang);
    if (duration) parts.push(`${labels.duration}: ${duration}.`);
    summary[lang] = parts.join(' ');
  }
  return summary;
}
