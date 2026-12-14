import { EXPECTED_RESOLUTION, STATUS_TRANSITIONS } from '../config/constants.js';
import { Complaint } from '../models/Complaint.js';
import { nextSequence } from '../models/Counter.js';
import { Department } from '../models/Department.js';
import { ApiError } from '../utils/ApiError.js';
import { fromGeoJson, isValidPoint, toGeoJson } from '../utils/geo.js';
import { localityKey } from '../utils/text.js';
import { buildAnalysis, extractFacts } from './ai/index.js';
import { findDuplicateCandidates } from './duplicate.service.js';
import { escalationInfo } from './escalation.service.js';
import { notifyCitizen } from './notification.service.js';
import { smsAdminsNewComplaint } from './sms/sms.service.js';

/* ------------------------------------------------------------------ */
/* Analysis                                                            */
/* ------------------------------------------------------------------ */

/**
 * Runs the full intelligence pipeline on a draft complaint without saving it:
 * fact extraction -> duplicate search -> priority matrix (including community reports) -> explanation.
 */
export async function analyzeDraft({ description, language, locality, landmark, coordinates, hasPhoto }) {
  const extraction = await extractFacts(description, { languageHint: language });
  const point = isValidPoint(coordinates) ? coordinates : null;
  const context = { locality, landmark: landmark || null, coordinates: point, hasPhoto: Boolean(hasPhoto) };

  const preliminary = buildAnalysis(extraction, context);
  const duplicates = await findDuplicateCandidates({
    category: preliminary.category,
    department: preliminary.department,
    localityKey: localityKey(locality),
    coordinates: point,
    description,
  });

  const analysis = buildAnalysis(extraction, { ...context, communityReports: duplicates.length });
  if (analysis.department) {
    const department = await Department.findOne({ code: analysis.department }).select('active').lean();
    if (department && !department.active) analysis.needsManualReview = true;
  }
  return { analysis, duplicates };
}

/* ------------------------------------------------------------------ */
/* Creation                                                            */
/* ------------------------------------------------------------------ */

async function generateComplaintId(date = new Date()) {
  const year = date.getFullYear();
  const seq = await nextSequence(`complaint-${year}`);
  return `CS-${year}-${String(seq).padStart(5, '0')}`;
}

export function toComplaintDocument({ analysis, duplicates, input, citizenId, imageUrl }) {
  return {
    citizenId,
    description: input.description,
    originalLanguage: analysis.language,
    inputMode: input.inputMode ?? 'text',
    locality: input.locality,
    localityKey: localityKey(input.locality),
    landmark: input.landmark || undefined,
    location: toGeoJson(input.coordinates),
    imageUrl,
    translatedSummary: analysis.translatedSummary,
    problemDescription: analysis.problemDescription,
    category: analysis.category,
    department: analysis.department,
    priority: analysis.priority,
    priorityScore: analysis.priorityScore,
    severity: analysis.severity,
    safetyRisk: analysis.safetyRisk,
    reportedDuration: analysis.reportedDuration ?? undefined,
    extracted: analysis.extracted,
    suggestedAction: analysis.suggestedAction,
    needsManualReview: analysis.needsManualReview,
    aiExplanation: analysis.explanation,
    duplicateReferences: duplicates.map(({ complaint, complaintId, score, reasons, distanceMeters }) => ({
      complaint,
      complaintId,
      score,
      reasons,
      distanceMeters: distanceMeters ?? undefined,
    })),
    duplicateStatus: duplicates.length ? 'suspected' : 'none',
  };
}

export async function createComplaint({ input, citizenId, imageUrl }) {
  const { analysis, duplicates } = await analyzeDraft({ ...input, hasPhoto: Boolean(imageUrl) });
  const complaintId = await generateComplaintId();
  const complaint = await Complaint.create({
    ...toComplaintDocument({ analysis, duplicates, input, citizenId, imageUrl }),
    complaintId,
    status: 'submitted',
    statusHistory: [{ status: 'submitted', changedBy: citizenId, changedByRole: 'citizen', note: 'Complaint submitted' }],
  });
  await notifyCitizen(complaint, 'submitted');
  await smsAdminsNewComplaint(complaint);
  return { complaint, duplicates };
}

/* ------------------------------------------------------------------ */
/* Serialisation                                                       */
/* ------------------------------------------------------------------ */

export function expectedResolution(priority) {
  const window = EXPECTED_RESOLUTION[priority];
  return window ? { ...window, guaranteed: false } : null;
}

export function serializeComplaint(doc, { forAdmin = false } = {}) {
  const c = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const citizen = c.citizenId && typeof c.citizenId === 'object' && c.citizenId.name ? c.citizenId : null;
  const result = {
    id: c._id.toString(),
    complaintId: c.complaintId,
    description: c.description,
    originalLanguage: c.originalLanguage,
    inputMode: c.inputMode,
    locality: c.locality,
    landmark: c.landmark ?? null,
    coordinates: fromGeoJson(c.location),
    imageUrl: c.imageUrl ?? null,
    translatedSummary: c.translatedSummary,
    problemDescription: c.problemDescription,
    category: c.category,
    department: c.department,
    departmentSource: c.departmentSource,
    priority: c.priority,
    priorityScore: c.priorityScore,
    severity: c.severity,
    safetyRisk: c.safetyRisk,
    reportedDuration: c.reportedDuration?.days != null ? c.reportedDuration : null,
    extracted: c.extracted,
    suggestedAction: c.suggestedAction,
    needsManualReview: c.needsManualReview,
    aiExplanation: c.aiExplanation,
    status: c.status,
    statusHistory: (c.statusHistory ?? []).map(({ status, note, changedByRole, at }) => ({ status, note, changedByRole, at })),
    resolvedAt: c.resolvedAt ?? null,
    duplicateStatus: c.duplicateStatus,
    duplicateReferences: (c.duplicateReferences ?? []).map((ref) => ({
      id: ref.complaint?.toString(),
      complaintId: ref.complaintId,
      score: ref.score,
      reasons: ref.reasons,
      distanceMeters: ref.distanceMeters ?? null,
    })),
    mergedIntoComplaintId: c.mergedIntoComplaintId ?? null,
    expectedResolution: expectedResolution(c.priority),
    escalation: escalationInfo(c),
    isDemo: Boolean(c.isDemo),
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
  if (forAdmin) {
    result.citizen = citizen ? { id: citizen._id.toString(), name: citizen.name, email: citizen.email } : null;
    result.mergedInto = c.mergedInto?.toString() ?? null;
  }
  return result;
}

/** Compact shape for tables and map markers. */
export function serializeComplaintSummary(c) {
  return {
    id: c._id.toString(),
    complaintId: c.complaintId,
    category: c.category,
    department: c.department,
    priority: c.priority,
    status: c.status,
    locality: c.locality,
    landmark: c.landmark ?? null,
    coordinates: fromGeoJson(c.location),
    originalLanguage: c.originalLanguage,
    description: c.description,
    duplicateStatus: c.duplicateStatus,
    needsManualReview: c.needsManualReview,
    mergedIntoComplaintId: c.mergedIntoComplaintId ?? null,
    escalation: escalationInfo(c),
    isDemo: Boolean(c.isDemo),
    createdAt: c.createdAt,
  };
}

/* ------------------------------------------------------------------ */
/* Workflow (admin actions)                                            */
/* ------------------------------------------------------------------ */

function applyStatus(complaint, status, { note, adminId, role = 'admin' }) {
  complaint.status = status;
  complaint.statusHistory.push({ status, note, changedBy: adminId, changedByRole: role, at: new Date() });
  if (status === 'resolved') complaint.resolvedAt = new Date();
  else if (complaint.resolvedAt) complaint.resolvedAt = undefined;
}

/** Keeps merged (duplicate) complaints in step with the complaint they were merged into. */
async function cascadeToMerged(parent, status, adminId) {
  const children = await Complaint.find({ mergedInto: parent._id });
  for (const child of children) {
    applyStatus(child, status, { note: `Updated together with ${parent.complaintId}`, adminId, role: 'system' });
    await child.save();
    await notifyCitizen(child, 'status_changed');
  }
}

export async function updateStatus(complaint, { status, note }, adminId) {
  if (complaint.mergedInto) {
    throw ApiError.badRequest(`This complaint was merged into ${complaint.mergedIntoComplaintId}. Update that complaint instead.`);
  }
  if (complaint.status === status) throw ApiError.badRequest('Complaint already has this status');
  const allowed = STATUS_TRANSITIONS[complaint.status] ?? [];
  if (!allowed.includes(status)) {
    throw ApiError.badRequest(`Cannot move a complaint from "${complaint.status}" to "${status}"`, { allowed });
  }
  if (status === 'assigned' && !complaint.department) {
    throw ApiError.badRequest('Assign a department before marking the complaint as assigned');
  }
  applyStatus(complaint, status, { note, adminId });
  await complaint.save();
  await notifyCitizen(complaint, 'status_changed', { note });
  await cascadeToMerged(complaint, status, adminId);
  return complaint;
}

export async function assignDepartment(complaint, { department, note }, adminId) {
  const target = await Department.findOne({ code: department }).lean();
  if (!target) throw ApiError.badRequest('Unknown department');
  if (!target.active) throw ApiError.badRequest('This department is currently inactive');

  complaint.department = department;
  complaint.departmentSource = 'admin';
  complaint.needsManualReview = false;
  const assignNote = note || `Assigned to ${target.name}`;
  if (['submitted', 'under_review'].includes(complaint.status)) {
    applyStatus(complaint, 'assigned', { note: assignNote, adminId });
  } else {
    complaint.statusHistory.push({ status: complaint.status, note: assignNote, changedBy: adminId, changedByRole: 'admin' });
  }
  await complaint.save();
  await notifyCitizen(complaint, 'department_assigned');
  return complaint;
}

export async function mergeComplaint(complaint, parentId, adminId) {
  if (complaint._id.equals(parentId)) throw ApiError.badRequest('A complaint cannot be merged into itself');
  if (complaint.mergedInto) throw ApiError.badRequest('Complaint is already merged');
  const parent = await Complaint.findById(parentId);
  if (!parent) throw ApiError.notFound('Target complaint not found');
  if (parent.mergedInto) throw ApiError.badRequest('Target complaint is itself merged; choose the primary complaint');

  complaint.mergedInto = parent._id;
  complaint.mergedIntoComplaintId = parent.complaintId;
  complaint.duplicateStatus = 'merged';
  complaint.department = parent.department;
  applyStatus(complaint, parent.status, {
    note: `Merged with ${parent.complaintId}; progress is tracked there`,
    adminId,
  });
  await complaint.save();
  await notifyCitizen(complaint, 'merged', { note: parent.complaintId });
  return complaint;
}

export async function retainComplaint(complaint, adminId) {
  complaint.duplicateStatus = 'retained';
  complaint.statusHistory.push({
    status: complaint.status,
    note: 'Reviewed: kept as a separate complaint',
    changedBy: adminId,
    changedByRole: 'admin',
  });
  await complaint.save();
  return complaint;
}

/** Complaints linked to this one in either direction (it references them, or they reference / merged into it). */
export async function findRelated(complaint) {
  const referencedIds = complaint.duplicateReferences.map((ref) => ref.complaint);
  const related = await Complaint.find({
    _id: { $ne: complaint._id },
    $or: [
      { _id: { $in: referencedIds } },
      { 'duplicateReferences.complaint': complaint._id },
      { mergedInto: complaint._id },
      ...(complaint.mergedInto ? [{ _id: complaint.mergedInto }] : []),
    ],
  })
    .sort({ createdAt: 1 })
    .limit(30)
    .lean();
  return related.map(serializeComplaintSummary);
}
