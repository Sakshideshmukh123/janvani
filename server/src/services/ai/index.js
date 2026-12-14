import crypto from 'node:crypto';
import { env } from '../../config/env.js';
import { localityKey } from '../../utils/text.js';
import { analyzeWithGemini, isGeminiConfigured } from './geminiProvider.js';
import { analyzeWithKeywords, maxRisk } from './keywordEngine.js';
import { computePriority } from './priorityEngine.js';
import { buildTemplateSummary, formatDuration } from './summary.js';
import { getCategory } from './taxonomy.js';

/* -------------------- small in-memory cache -------------------- */
// The citizen previews the analysis and then submits; caching avoids a second LLM call for the same text.
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_MAX = 300;
const cache = new Map();

function cacheKey(text, languageHint) {
  return crypto.createHash('sha256').update(`${languageHint}|${text}`).digest('hex');
}

function cacheGet(key) {
  const entry = cache.get(key);
  if (!entry || entry.expires < Date.now()) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function cacheSet(key, value) {
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(key, { value, expires: Date.now() + CACHE_TTL_MS });
}

/* -------------------- fact extraction -------------------- */

/**
 * Combines LLM facts with the rule engine. Safety is merged conservatively: the higher of the two
 * risk levels wins, so a model that under-reads a hazard cannot hide it.
 */
function mergeFacts(llm, rules) {
  const safetyRisk = maxRisk(llm.safetyRisk, maxRisk(getCategory(llm.categoryCode).defaultSafety, rules.safetyRisk));
  return {
    ...llm,
    safetyRisk,
    safetyRaisedByRules: safetyRisk !== llm.safetyRisk,
    duration: llm.duration ?? rules.duration,
    landmarkMention: llm.landmarkMention ?? rules.landmarkMention,
    localityMention: rules.localityMention ?? llm.localityMention,
    vulnerableLocation: llm.vulnerableLocation || rules.vulnerableLocation,
    wideAreaImpact: llm.wideAreaImpact || rules.wideAreaImpact,
    evidence: {
      category: llm.evidence.category.length ? llm.evidence.category : rules.evidence.category,
      safety: [...new Set([...llm.evidence.safety, ...rules.evidence.safety])],
      severity: rules.evidence.severity,
      vulnerable: rules.evidence.vulnerable,
      wideArea: rules.evidence.wideArea,
    },
    alternatives: rules.alternatives,
  };
}

/** Extracts structured facts from complaint text using Gemini when available, else the keyword engine. */
export async function extractFacts(text, { languageHint } = {}) {
  const key = cacheKey(text, languageHint);
  const cached = cacheGet(key);
  if (cached) return cached;

  const rules = analyzeWithKeywords(text, { languageHint });
  let result;

  if (isGeminiConfigured()) {
    try {
      const llm = await analyzeWithGemini(text, { languageHint });
      result = { facts: mergeFacts(llm, rules), engine: 'gemini', model: env.gemini.model, fallbackReason: null };
    } catch (error) {
      console.warn('[ai] Gemini unavailable, using keyword engine:', error.message);
      result = { facts: rules, engine: 'keyword', model: null, fallbackReason: 'llm_unavailable' };
    }
  } else {
    result = { facts: rules, engine: 'keyword', model: null, fallbackReason: 'llm_not_configured' };
  }

  cacheSet(key, result);
  return result;
}

/* -------------------- final analysis -------------------- */

function missingInformation({ facts, locality, landmark, coordinates, hasPhoto, categoryCode }) {
  const missing = [];
  if (categoryCode === 'unclassified') missing.push('category');
  if (!landmark) missing.push('landmark');
  if (!coordinates) missing.push('exact_location');
  if (!facts.duration) missing.push('duration');
  if (!hasPhoto) missing.push('photo');
  if (facts.localityMention && locality && localityKey(facts.localityMention.name) !== localityKey(locality)) {
    missing.push('locality_conflict');
  }
  return missing;
}

/**
 * Builds the complete, explainable analysis for a complaint.
 * @param {object} extraction  result of extractFacts()
 * @param {object} context     { locality, landmark, coordinates, hasPhoto, communityReports }
 */
export function buildAnalysis(extraction, context) {
  const { facts, engine, model, fallbackReason } = extraction;
  const category = getCategory(facts.categoryCode);
  const landmark = context.landmark || facts.landmarkMention || null;
  const landmarkFromText = !context.landmark && Boolean(facts.landmarkMention);
  const priority = computePriority(facts, { communityReports: context.communityReports ?? 0 });

  const summary =
    facts.summary ??
    buildTemplateSummary({
      categoryCode: category.code,
      locality: context.locality,
      landmark,
      landmarkFromText,
      durationDays: facts.duration?.days,
    });

  return {
    language: facts.language,
    category: category.code,
    categoryLabel: category.label,
    department: category.department,
    needsManualReview: category.department === null || facts.confidence < 0.5,
    problemDescription: facts.problemDescription ?? summary.en,
    locality: context.locality,
    landmark,
    extracted: {
      locality: facts.localityMention?.name ?? null,
      landmark: facts.landmarkMention ?? null,
    },
    reportedDuration: facts.duration
      ? { text: formatDuration(facts.duration.days, 'en'), days: facts.duration.days }
      : null,
    safetyRisk: facts.safetyRisk,
    severity: facts.severity,
    priority: priority.priority,
    priorityScore: priority.score,
    suggestedAction: category.suggestedAction,
    translatedSummary: summary,
    explanation: {
      engine,
      model,
      fallbackReason,
      confidence: facts.confidence,
      language: { detected: facts.language, confidence: facts.languageConfidence },
      department: {
        category: category.code,
        department: category.department,
        evidence: facts.evidence.category,
        alternatives: facts.alternatives ?? [],
      },
      priority,
      evidence: { ...facts.evidence, duration: facts.duration?.evidence ?? null },
      safetyRaisedByRules: Boolean(facts.safetyRaisedByRules),
      categoryDefaultSafety: category.defaultSafety,
      missingInfo: missingInformation({ facts, ...context, landmark, categoryCode: category.code }),
      modelReasoning: facts.modelReasoning ?? null,
      analyzedAt: new Date().toISOString(),
    },
  };
}
