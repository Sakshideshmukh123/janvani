/**
 * Transparent, configurable priority matrix.
 *
 * score = category base score
 *       + safety risk points
 *       + severity points
 *       + public impact points (vulnerable location, wide area)
 *       + reported duration points
 *       + community reports (similar open complaints nearby, capped)
 *
 * P1 if score >= thresholds.P1 OR safety risk is in overrides.forceP1SafetyLevels
 * P2 if score >= thresholds.P2, otherwise P3.
 *
 * The safety override means a single report of a live wire is critical even
 * when nobody else has reported it yet.
 */
export const PRIORITY_RULES = Object.freeze({
  version: '1.0',
  thresholds: { P1: 70, P2: 30 },
  points: {
    safetyRisk: { none: 0, low: 5, medium: 20, high: 45 },
    severity: { low: 0, medium: 8, high: 15 },
    vulnerableLocation: 12,
    wideAreaImpact: 10,
    duration: [
      { minDays: 7, points: 10 },
      { minDays: 3, points: 5 },
    ],
    communityReportEach: 5,
    communityReportMax: 15,
  },
  overrides: {
    forceP1SafetyLevels: ['high'],
  },
});
