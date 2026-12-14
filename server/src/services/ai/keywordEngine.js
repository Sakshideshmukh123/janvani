import { normalizeText } from '../../utils/text.js';
import { detectLanguage } from './languageDetect.js';
import { extractDuration, extractLandmark, extractLocalityMention } from './extractors.js';
import { compileTerms, findTerms } from './matcher.js';
import { CATEGORIES, SIGNALS, UNKNOWN_CATEGORY } from './taxonomy.js';

const MIN_CATEGORY_SCORE = 2;
const RISK_ORDER = ['none', 'low', 'medium', 'high'];

const compiledCategories = CATEGORIES.map((category) => ({
  category,
  terms: compileTerms(category.keywords),
}));
const compiledSignals = Object.fromEntries(
  Object.entries(SIGNALS).map(([name, pairs]) => [name, compileTerms(pairs)]),
);

export function maxRisk(a, b) {
  return RISK_ORDER.indexOf(a) >= RISK_ORDER.indexOf(b) ? a : b;
}

function scoreCategories(normalized) {
  return compiledCategories
    .map(({ category, terms }) => {
      const hits = findTerms(normalized, terms);
      const score = hits.reduce((sum, hit) => sum + hit.value, 0);
      return { category, score, terms: hits.map((hit) => hit.term) };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || b.category.baseScore - a.category.baseScore);
}

function severityFromCount(count) {
  if (count >= 2) return 'high';
  if (count === 1) return 'medium';
  return 'low';
}

/**
 * Deterministic, offline complaint analysis. Always available; also used to cross-check the LLM.
 * Returns the same "facts" shape as the Gemini provider.
 */
export function analyzeWithKeywords(text, { languageHint } = {}) {
  const normalized = normalizeText(text);
  const language = detectLanguage(text, languageHint);

  const ranked = scoreCategories(normalized);
  const best = ranked[0];
  const classified = best && best.score >= MIN_CATEGORY_SCORE;
  const category = classified ? best.category : UNKNOWN_CATEGORY;

  const safetyHits = findTerms(normalized, compiledSignals.safety);
  const signalRisk = safetyHits.reduce((level, hit) => maxRisk(level, hit.value), 'none');
  const safetyRisk = maxRisk(category.defaultSafety, signalRisk);

  const severityHits = findTerms(normalized, compiledSignals.severity);
  const vulnerableHits = findTerms(normalized, compiledSignals.vulnerable);
  const wideAreaHits = findTerms(normalized, compiledSignals.wideArea);

  // Confidence grows with the winning score and with the margin over the runner-up.
  const runnerUp = ranked[1]?.score ?? 0;
  const confidence = classified
    ? Math.min(0.95, 0.45 + best.score * 0.07 + (best.score - runnerUp) * 0.05)
    : 0.2;

  return {
    language: language.language,
    languageConfidence: language.confidence,
    categoryCode: category.code,
    confidence: Math.round(confidence * 100) / 100,
    alternatives: ranked.slice(1, 3).map((entry) => ({ category: entry.category.code, score: entry.score })),
    problemDescription: null,
    localityMention: extractLocalityMention(text),
    landmarkMention: extractLandmark(text),
    duration: extractDuration(text),
    safetyRisk,
    severity: severityFromCount(severityHits.length),
    vulnerableLocation: vulnerableHits.length > 0,
    wideAreaImpact: wideAreaHits.length > 0,
    evidence: {
      category: classified ? best.terms : [],
      safety: safetyHits.map((hit) => hit.term),
      severity: severityHits.map((hit) => hit.term),
      vulnerable: vulnerableHits.map((hit) => hit.term),
      wideArea: wideAreaHits.map((hit) => hit.term),
    },
    summary: null,
    modelReasoning: null,
  };
}
