import { PRIORITY_RULES } from '../../config/priorityRules.js';
import { getCategory } from './taxonomy.js';

/**
 * Applies the priority matrix to extracted facts.
 * Returns the priority plus a factor-by-factor breakdown that the UI shows as the explanation.
 */
export function computePriority(facts, { communityReports = 0, rules = PRIORITY_RULES } = {}) {
  const category = getCategory(facts.categoryCode);
  const { points } = rules;
  const factors = [];
  const add = (factor, value, detail) => {
    if (value > 0) factors.push({ factor, points: value, detail });
  };

  add('category_base', category.baseScore, { category: category.code });
  add('safety_risk', points.safetyRisk[facts.safetyRisk] ?? 0, { level: facts.safetyRisk });
  add('severity', points.severity[facts.severity] ?? 0, { level: facts.severity });
  if (facts.vulnerableLocation) add('vulnerable_location', points.vulnerableLocation, { terms: facts.evidence?.vulnerable ?? [] });
  if (facts.wideAreaImpact) add('wide_area_impact', points.wideAreaImpact, { terms: facts.evidence?.wideArea ?? [] });

  const days = facts.duration?.days;
  if (Number.isFinite(days)) {
    const rule = points.duration.find((entry) => days >= entry.minDays);
    if (rule) add('reported_duration', rule.points, { days });
  }

  if (communityReports > 0) {
    add('community_reports', Math.min(points.communityReportMax, communityReports * points.communityReportEach), {
      count: communityReports,
    });
  }

  const score = factors.reduce((sum, f) => sum + f.points, 0);
  const safetyOverride = rules.overrides.forceP1SafetyLevels.includes(facts.safetyRisk);

  let priority = 'P3';
  if (score >= rules.thresholds.P1 || safetyOverride) priority = 'P1';
  else if (score >= rules.thresholds.P2) priority = 'P2';

  return {
    priority,
    score,
    factors,
    thresholds: rules.thresholds,
    safetyOverride: safetyOverride && score < rules.thresholds.P1,
    rulesVersion: rules.version,
  };
}
