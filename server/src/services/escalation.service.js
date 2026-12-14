import { env } from '../config/env.js';
import { OPEN_STATUSES } from '../config/constants.js';

const HOUR_MS = 60 * 60 * 1000;

/** Configured threshold in hours for a priority, or null when escalation is disabled for it. */
export function thresholdHours(priority) {
  const hours = env.escalationHours[priority];
  return Number.isFinite(hours) && hours > 0 ? hours : null;
}

/**
 * Smart escalation is an internal dashboard flag: it highlights open complaints that have
 * exceeded the configured time. It does not notify any external authority.
 */
export function escalationInfo(complaint, now = Date.now()) {
  const threshold = thresholdHours(complaint.priority);
  const isOpen = OPEN_STATUSES.includes(complaint.status) && !complaint.mergedInto;
  const hoursOpen = Math.floor((now - new Date(complaint.createdAt).getTime()) / HOUR_MS);
  const escalated = Boolean(threshold && isOpen && hoursOpen >= threshold);
  return {
    escalated,
    hoursOpen: isOpen ? hoursOpen : null,
    thresholdHours: threshold,
    overdueByHours: escalated ? hoursOpen - threshold : 0,
  };
}

/** Mongo filter matching every currently escalated complaint. */
export function escalatedFilter(now = Date.now()) {
  const clauses = ['P1', 'P2']
    .map((priority) => ({ priority, hours: thresholdHours(priority) }))
    .filter((entry) => entry.hours)
    .map(({ priority, hours }) => ({ priority, createdAt: { $lte: new Date(now - hours * HOUR_MS) } }));
  if (clauses.length === 0) return { _id: null };
  return { status: { $in: OPEN_STATUSES }, mergedInto: { $exists: false }, $or: clauses };
}
