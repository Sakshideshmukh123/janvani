export const ROLES = Object.freeze({ CITIZEN: 'citizen', ADMIN: 'admin' });

export const LANGUAGES = Object.freeze(['en', 'mr', 'hi']);

export const PRIORITIES = Object.freeze(['P1', 'P2', 'P3']);

export const RISK_LEVELS = Object.freeze(['none', 'low', 'medium', 'high']);
export const SEVERITY_LEVELS = Object.freeze(['low', 'medium', 'high']);

export const STATUSES = Object.freeze([
  'submitted',
  'under_review',
  'assigned',
  'in_progress',
  'resolved',
  'rejected',
]);

export const OPEN_STATUSES = Object.freeze(['submitted', 'under_review', 'assigned', 'in_progress']);

/** Allowed status transitions. Admins can only move a complaint along these edges. */
export const STATUS_TRANSITIONS = Object.freeze({
  submitted: ['under_review', 'assigned', 'rejected'],
  under_review: ['assigned', 'rejected'],
  assigned: ['in_progress', 'under_review', 'rejected'],
  in_progress: ['resolved', 'assigned'],
  resolved: ['in_progress'],
  rejected: ['under_review'],
});

/**
 * Indicative resolution windows shown on the receipt.
 * These are estimates for citizen guidance, NOT a guaranteed service level.
 */
export const EXPECTED_RESOLUTION = Object.freeze({
  P1: { minHours: 24, maxHours: 48, unit: 'hours', min: 24, max: 48 },
  P2: { minHours: 72, maxHours: 120, unit: 'working_days', min: 3, max: 5 },
  P3: { minHours: 168, maxHours: 240, unit: 'working_days', min: 7, max: 10 },
});

export const DUPLICATE_STATUS = Object.freeze(['none', 'suspected', 'merged', 'retained']);
