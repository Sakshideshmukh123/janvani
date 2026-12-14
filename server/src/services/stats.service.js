import { OPEN_STATUSES } from '../config/constants.js';
import { DEPARTMENTS } from '../config/departments.js';
import { Complaint } from '../models/Complaint.js';
import { Department } from '../models/Department.js';
import { escalatedFilter, escalationInfo } from './escalation.service.js';
import { serializeComplaintSummary } from './complaint.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const NOT_MERGED = { mergedInto: { $exists: false } };

function toCountMap(rows) {
  return Object.fromEntries(rows.map((row) => [row._id ?? 'unassigned', row.count]));
}

function countBy(field, match = {}) {
  return Complaint.aggregate([{ $match: match }, { $group: { _id: `$${field}`, count: { $sum: 1 } } }]);
}

/** Start of the ISO-ish week (Monday 00:00 local). */
function startOfWeek(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

async function weeklyTrend(weeks = 8) {
  const firstWeek = startOfWeek(new Date(Date.now() - (weeks - 1) * 7 * DAY_MS));
  const [submitted, resolved] = await Promise.all([
    Complaint.find({ createdAt: { $gte: firstWeek } }).select('createdAt').lean(),
    Complaint.find({ resolvedAt: { $gte: firstWeek } }).select('resolvedAt').lean(),
  ]);
  const buckets = Array.from({ length: weeks }, (_, i) => {
    const start = new Date(firstWeek.getTime() + i * 7 * DAY_MS);
    return { weekStart: start.toISOString(), submitted: 0, resolved: 0 };
  });
  const indexOf = (date) => Math.floor((startOfWeek(date) - firstWeek) / (7 * DAY_MS));
  submitted.forEach(({ createdAt }) => buckets[indexOf(createdAt)] && (buckets[indexOf(createdAt)].submitted += 1));
  resolved.forEach(({ resolvedAt }) => buckets[indexOf(resolvedAt)] && (buckets[indexOf(resolvedAt)].resolved += 1));
  return buckets;
}

/** Per-department workload and resolution performance. */
export async function departmentPerformance() {
  const [rows, departments, escalated] = await Promise.all([
    Complaint.aggregate([
      { $match: NOT_MERGED },
      {
        $group: {
          _id: '$department',
          total: { $sum: 1 },
          open: { $sum: { $cond: [{ $in: ['$status', OPEN_STATUSES] }, 1, 0] } },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } },
          critical: {
            $sum: { $cond: [{ $and: [{ $eq: ['$priority', 'P1'] }, { $in: ['$status', OPEN_STATUSES] }] }, 1, 0] },
          },
          avgResolutionMs: {
            $avg: { $cond: [{ $ifNull: ['$resolvedAt', false] }, { $subtract: ['$resolvedAt', '$createdAt'] }, null] },
          },
        },
      },
    ]),
    Department.find().lean(),
    Complaint.aggregate([{ $match: escalatedFilter() }, { $group: { _id: '$department', count: { $sum: 1 } } }]),
  ]);
  const escalatedMap = toCountMap(escalated);
  return DEPARTMENTS.map((config) => {
    const stored = departments.find((d) => d.code === config.code);
    const row = rows.find((r) => r._id === config.code);
    const total = row?.total ?? 0;
    const resolved = row?.resolved ?? 0;
    return {
      id: stored?._id.toString() ?? null,
      code: config.code,
      name: stored?.name ?? config.name,
      description: stored?.description ?? config.description,
      active: stored?.active ?? true,
      total,
      open: row?.open ?? 0,
      resolved,
      critical: row?.critical ?? 0,
      escalated: escalatedMap[config.code] ?? 0,
      resolutionRate: total ? Math.round((resolved / total) * 100) : 0,
      avgResolutionHours: row?.avgResolutionMs ? Math.round(row.avgResolutionMs / 3600000) : null,
    };
  });
}

/**
 * Community issue clusters: several open complaints of the same category in the same locality
 * within the last 30 days. Signals an area-level problem rather than an isolated report.
 */
export async function issueClusters({ days = 30, minSize = 2, limit = 10 } = {}) {
  const since = new Date(Date.now() - days * DAY_MS);
  const rows = await Complaint.aggregate([
    { $match: { createdAt: { $gte: since }, status: { $in: OPEN_STATUSES }, category: { $ne: 'unclassified' } } },
    { $sort: { createdAt: 1 } },
    {
      $group: {
        _id: { localityKey: '$localityKey', category: '$category' },
        locality: { $first: '$locality' },
        department: { $first: '$department' },
        count: { $sum: 1 },
        complaintIds: { $push: '$complaintId' },
        priorities: { $addToSet: '$priority' },
        coords: { $push: '$location.coordinates' },
        firstReportedAt: { $min: '$createdAt' },
        lastReportedAt: { $max: '$createdAt' },
        isDemo: { $min: '$isDemo' },
      },
    },
    { $match: { count: { $gte: minSize } } },
    { $sort: { count: -1, lastReportedAt: -1 } },
    { $limit: limit },
  ]);
  return rows.map((row) => {
    const points = row.coords.filter((c) => Array.isArray(c) && c.length === 2);
    const center = points.length
      ? {
          lat: points.reduce((sum, c) => sum + c[1], 0) / points.length,
          lng: points.reduce((sum, c) => sum + c[0], 0) / points.length,
        }
      : null;
    const highest = ['P1', 'P2', 'P3'].find((p) => row.priorities.includes(p));
    return {
      locality: row.locality,
      category: row._id.category,
      department: row.department,
      count: row.count,
      complaintIds: row.complaintIds,
      highestPriority: highest,
      center,
      firstReportedAt: row.firstReportedAt,
      lastReportedAt: row.lastReportedAt,
      isDemo: Boolean(row.isDemo),
    };
  });
}

export async function escalatedComplaints(limit = 10) {
  const rows = await Complaint.find(escalatedFilter()).sort({ createdAt: 1 }).limit(limit).lean();
  return rows.map((row) => ({ ...serializeComplaintSummary(row), escalation: escalationInfo(row) }));
}

export async function dashboardStats() {
  const openFilter = { status: { $in: OPEN_STATUSES }, ...NOT_MERGED };
  const [total, pending, critical, resolved, escalatedCount, byDepartment, byPriority, trend, performance, recent, escalations, clusters, needsReview] =
    await Promise.all([
      Complaint.countDocuments(),
      Complaint.countDocuments(openFilter),
      Complaint.countDocuments({ ...openFilter, priority: 'P1' }),
      Complaint.countDocuments({ status: 'resolved' }),
      Complaint.countDocuments(escalatedFilter()),
      countBy('department', NOT_MERGED),
      countBy('priority', openFilter),
      weeklyTrend(8),
      departmentPerformance(),
      Complaint.find().sort({ createdAt: -1 }).limit(8).lean(),
      escalatedComplaints(6),
      issueClusters({ limit: 6 }),
      Complaint.countDocuments({ ...openFilter, needsManualReview: true }),
    ]);

  return {
    summary: { total, pending, critical, resolved, escalated: escalatedCount, needsReview },
    byDepartment: toCountMap(byDepartment),
    byPriority: toCountMap(byPriority),
    weeklyTrend: trend,
    resolution: performance.map(({ code, open, resolved: done, avgResolutionHours, resolutionRate }) => ({
      department: code,
      open,
      resolved: done,
      avgResolutionHours,
      resolutionRate,
    })),
    recent: recent.map(serializeComplaintSummary),
    escalations,
    clusters,
  };
}

export async function analyticsStats() {
  const [byCategory, byLanguage, byStatus, byEngine, byInputMode, byDuplicate, resolutionByPriority, performance] =
    await Promise.all([
      countBy('category'),
      countBy('originalLanguage'),
      countBy('status'),
      countBy('aiExplanation.engine'),
      countBy('inputMode'),
      countBy('duplicateStatus'),
      Complaint.aggregate([
        { $match: { resolvedAt: { $exists: true } } },
        {
          $group: {
            _id: '$priority',
            count: { $sum: 1 },
            avgMs: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } },
          },
        },
      ]),
      departmentPerformance(),
    ]);

  return {
    byCategory: toCountMap(byCategory),
    byLanguage: toCountMap(byLanguage),
    byStatus: toCountMap(byStatus),
    byEngine: toCountMap(byEngine),
    byInputMode: toCountMap(byInputMode),
    byDuplicateStatus: toCountMap(byDuplicate),
    resolutionByPriority: Object.fromEntries(
      resolutionByPriority.map((row) => [row._id, { count: row.count, avgHours: Math.round(row.avgMs / 3600000) }]),
    ),
    departments: performance,
  };
}
