import { LOCALITIES } from '../../config/localities.js';
import { hasDevanagari, normalizeText } from '../../utils/text.js';
import { compileTerms, findTerms } from './matcher.js';
import { CATEGORIES } from './taxonomy.js';

/* ------------------------------------------------------------------ */
/* Reported duration                                                   */
/* ------------------------------------------------------------------ */

const NUMBER_WORDS = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, few: 3, several: 4, couple: 2,
  // Marathi
  'एका': 1, 'एक': 1, 'दोन': 2, 'तीन': 3, 'चार': 4, 'पाच': 5, 'सहा': 6, 'सात': 7, 'आठ': 8, 'नऊ': 9, 'दहा': 10,
  'पंधरा': 15, 'वीस': 20, 'काही': 3, 'अनेक': 5,
  // Hindi
  'दो': 2, 'पांच': 5, 'छह': 6, 'छः': 6, 'नौ': 9, 'दस': 10, 'पंद्रह': 15, 'बीस': 20, 'कई': 4, 'कुछ': 3,
};

const UNIT_DAYS = {
  hour: 1 / 24, day: 1, week: 7, month: 30,
  'तास': 1 / 24, 'दिवस': 1, 'आठवड': 7, 'महिन': 30,
  'घंट': 1 / 24, 'दिन': 1, 'हफ्त': 7, 'हफ़्त': 7, 'सप्ताह': 7, 'महीन': 30,
};

const numberAlternation = Object.keys(NUMBER_WORDS)
  .map((w) => normalizeText(w).trim())
  .sort((a, b) => b.length - a.length)
  .join('|');

const EN_DURATION = new RegExp(`\\s(\\d{1,3}|${numberAlternation})\\s+(?:of\\s+)?(hour|day|week|month)s?\\s`);
const DEVANAGARI_DURATION = new RegExp(
  `\\s(\\d{1,3}|${numberAlternation})\\s*(तास|दिवस|आठवड|महिन|घंट|दिन|हफ्त|${normalizeText('हफ़्त').trim()}|सप्ताह|महीन)`,
);

// Relative expressions that imply a duration.
const RELATIVE_DURATIONS = compileTerms([
  ['since yesterday', 1], ['from yesterday', 1], ['since last week', 7], ['for a week', 7], ['since last month', 30],
  ['for weeks', 14], ['for months', 60], ['since morning', 0.25], ['since last night', 0.5],
  ['कालपासून', 1], ['काल पासून', 1], ['गेल्या आठवड्या', 7], ['आठवडाभर', 7], ['महिनाभर', 30], ['सकाळपासून', 0.25],
  ['गेल्या महिन्या', 30],
  ['कल से', 1], ['पिछले हफ्ते', 7], ['पिछले सप्ताह', 7], ['पिछले महीने', 30], ['सुबह से', 0.25], ['हफ्ते भर', 7],
]);

function formatDays(days) {
  if (days < 1) return `${Math.max(1, Math.round(days * 24))} hours`;
  if (days % 30 === 0 && days >= 30) return `${days / 30} month${days === 30 ? '' : 's'}`;
  if (days % 7 === 0 && days >= 7) return `${days / 7} week${days === 7 ? '' : 's'}`;
  return `${days} day${days === 1 ? '' : 's'}`;
}

/** Finds how long the citizen says the problem has existed. Returns null if not stated. */
export function extractDuration(text) {
  const normalized = normalizeText(text);
  const match = normalized.match(EN_DURATION) || normalized.match(DEVANAGARI_DURATION);
  if (match) {
    const quantity = /^\d+$/.test(match[1]) ? Number(match[1]) : NUMBER_WORDS[match[1]];
    const unitKey = Object.keys(UNIT_DAYS).find((unit) => normalizeText(unit).trim() === match[2]) ?? match[2];
    const unitDays = UNIT_DAYS[unitKey];
    if (quantity && unitDays) {
      const days = Math.round(quantity * unitDays * 100) / 100;
      return { text: formatDays(days), days, evidence: match[0].trim() };
    }
  }
  const relative = findTerms(normalized, RELATIVE_DURATIONS)[0];
  if (relative) return { text: formatDays(relative.value), days: relative.value, evidence: relative.term };
  return null;
}

/* ------------------------------------------------------------------ */
/* Landmark (only what the citizen actually wrote)                     */
/* ------------------------------------------------------------------ */

const EN_LANDMARK_LEAD = /\b(?:near|opposite|beside|behind|next to|in front of|close to|outside|opp\.?)\s+/gi;
const EN_STOP = new Set([
  'for', 'since', 'from', 'and', 'in', 'on', 'at', 'which', 'where', 'is', 'are', 'was', 'were', 'has', 'have',
  'it', 'there', 'with', 'causing', 'so', 'because', 'but', 'that', 'its', 'this', 'please', 'today',
  'every', 'daily', 'each', 'during', 'till', 'until', 'after', 'before', 'due', 'last', 'yesterday', 'tonight', 'now',
  'morning', 'evening', 'night', 'which', 'who', 'where', 'when', 'not', 'no',
]);
const EN_ARTICLES = new Set(['the', 'a', 'an', 'our', 'my']);

const DEVANAGARI_STOP = new Set([
  'आमच्या', 'आमची', 'आमचा', 'आमचे', 'या', 'त्या', 'हा', 'ही', 'हे', 'तो', 'ती', 'ते', 'आणि', 'येथे', 'इथे', 'आहे',
  'हमारे', 'हमारी', 'हमारा', 'इस', 'उस', 'यह', 'वह', 'और', 'है', 'में', 'पर', 'से', 'का', 'की', 'के',
]);

const categoryTerms = compileTerms(CATEGORIES.flatMap((c) => c.keywords.map(([term]) => [term, true])));

function isProblemWord(word) {
  return findTerms(normalizeText(word), categoryTerms).length > 0;
}

function extractEnglishLandmark(text) {
  for (const match of text.matchAll(EN_LANDMARK_LEAD)) {
    const rest = text.slice(match.index + match[0].length).split(/[,.;!?\n]/)[0];
    const words = rest.split(/\s+/).filter(Boolean);
    const leading = [];
    while (words.length && EN_ARTICLES.has(words[0].toLowerCase())) leading.push(words.shift());
    const picked = [];
    for (const word of words) {
      if (EN_STOP.has(word.toLowerCase()) || picked.length === 5) break;
      picked.push(word);
    }
    if (picked.length) return [match[0].trim(), ...leading, ...picked].join(' ');
  }
  return null;
}

// Marathi postpositions are usually attached: शाळेजवळ, मंदिरासमोर, शाळेच्या जवळ
const MR_LANDMARK = /([ऀ-ॿ]+\s+)?([ऀ-ॿ]+?(?:च्या\s*)?(?:जवळ|समोर|शेजारी|बाजूला|मागे))(?=[\s,.।!?]|$)/u;
// Hindi: "स्कूल के पास", "मंदिर के सामने"
const HI_LANDMARK = /([ऀ-ॿ]+\s+)?([ऀ-ॿ]+\s+के\s+(?:पास|सामने|पीछे|बगल\s+में|नजदीक|नज़दीक))/u;

function extractDevanagariLandmark(text) {
  const match = text.match(HI_LANDMARK) || text.match(MR_LANDMARK);
  if (!match) return null;
  const [, previous, phrase] = match;
  const previousWord = previous?.trim();
  if (previousWord && !DEVANAGARI_STOP.has(previousWord) && !isProblemWord(previousWord)) {
    return `${previousWord} ${phrase}`.trim();
  }
  return phrase.trim();
}

/** Extracts a landmark phrase exactly as written in the complaint, or null. */
export function extractLandmark(text) {
  if (!text) return null;
  return hasDevanagari(text) ? extractDevanagariLandmark(text) ?? extractEnglishLandmark(text) : extractEnglishLandmark(text);
}

/* ------------------------------------------------------------------ */
/* Locality mentioned in text (matched against the known ward list)    */
/* ------------------------------------------------------------------ */

const localityTerms = compileTerms(
  LOCALITIES.flatMap((loc) => [[loc.name, loc.name], ...loc.aliases.map((alias) => [alias, loc.name])]),
);

/** Returns the canonical locality name if the complaint text mentions a known ward, otherwise null. */
export function extractLocalityMention(text) {
  const hit = findTerms(normalizeText(text), localityTerms)[0];
  return hit ? { name: hit.value, mentionedAs: hit.term } : null;
}

/** True if `phrase` literally appears in `text` (used to reject invented values from an LLM). */
export function appearsInText(phrase, text) {
  if (!phrase) return false;
  const needle = normalizeText(phrase).trim();
  return needle.length > 0 && normalizeText(text).includes(needle);
}
