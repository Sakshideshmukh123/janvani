export const STATUSES = ['submitted', 'under_review', 'assigned', 'in_progress', 'resolved', 'rejected'];
export const PRIORITIES = ['P1', 'P2', 'P3'];
export const DEPARTMENT_CODES = ['solid_waste', 'water_sewerage', 'roads', 'electrical', 'public_health'];

/** Mirrors the server's workflow so the UI only offers valid next steps (the server still enforces it). */
export const STATUS_TRANSITIONS = {
  submitted: ['under_review', 'assigned', 'rejected'],
  under_review: ['assigned', 'rejected'],
  assigned: ['in_progress', 'under_review', 'rejected'],
  in_progress: ['resolved', 'assigned'],
  resolved: ['in_progress'],
  rejected: ['under_review'],
};

export const FLAG_LABELS = {
  escalated: 'Escalated',
  duplicates: 'Possible duplicates',
  review: 'Needs manual review',
};
