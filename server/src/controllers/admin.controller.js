import { OPEN_STATUSES } from '../config/constants.js';
import { Complaint } from '../models/Complaint.js';
import { Department } from '../models/Department.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex } from '../utils/text.js';
import { serializeComplaintSummary } from '../services/complaint.service.js';
import { escalatedFilter } from '../services/escalation.service.js';
import { analyticsStats, dashboardStats, departmentPerformance, issueClusters } from '../services/stats.service.js';

export async function dashboard(_req, res) {
  res.json(await dashboardStats());
}

export async function analytics(_req, res) {
  res.json(await analyticsStats());
}

function buildListFilter({ search, department, priority, status, flag }) {
  const filter = {};
  if (department === 'unassigned') filter.department = null;
  else if (department) filter.department = department;
  if (priority) filter.priority = priority;
  if (status === 'open') filter.status = { $in: OPEN_STATUSES };
  else if (status) filter.status = status;
  if (flag === 'duplicates') filter.duplicateStatus = 'suspected';
  if (flag === 'review') filter.needsManualReview = true;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ complaintId: pattern }, { description: pattern }, { locality: pattern }, { landmark: pattern }];
  }
  if (flag === 'escalated') return { $and: [filter, escalatedFilter()] };
  return filter;
}

const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  priority: { priority: 1, createdAt: -1 },
};

export async function listAllComplaints(req, res) {
  const { page, limit, sort, ...filters } = req.validatedQuery;
  const filter = buildListFilter(filters);
  const [items, total] = await Promise.all([
    Complaint.find(filter).sort(SORTS[sort]).skip((page - 1) * limit).limit(limit).lean(),
    Complaint.countDocuments(filter),
  ]);
  res.json({ items: items.map(serializeComplaintSummary), page, limit, total, pages: Math.ceil(total / limit) });
}

export async function listDepartments(_req, res) {
  res.json({ departments: await departmentPerformance() });
}

export async function updateDepartment(req, res) {
  const department = await Department.findByIdAndUpdate(req.params.id, req.body, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!department) throw ApiError.notFound('Department not found');
  res.json({ departments: await departmentPerformance() });
}

/** Markers for the issue map. Only complaints with citizen-provided (or clearly labelled demo) coordinates. */
export async function mapData(req, res) {
  const { includeDemo, priority, department, status } = req.validatedQuery;
  const filter = { location: { $exists: true }, mergedInto: { $exists: false } };
  if (includeDemo === 'false') filter.isDemo = false;
  if (priority) filter.priority = priority;
  if (department) filter.department = department;
  if (status === 'open') filter.status = { $in: OPEN_STATUSES };

  const [markers, withoutLocation, clusters] = await Promise.all([
    Complaint.find(filter).sort({ createdAt: -1 }).limit(1000).lean(),
    Complaint.countDocuments({ ...filter, location: { $exists: false } }),
    issueClusters({ limit: 20 }),
  ]);
  res.json({
    markers: markers.map(serializeComplaintSummary),
    withoutLocation,
    clusters: clusters.filter((cluster) => cluster.center && (includeDemo === 'true' || !cluster.isDemo)),
  });
}

export async function clusters(_req, res) {
  res.json({ clusters: await issueClusters({ limit: 20 }) });
}
