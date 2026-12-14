import { ROLES } from '../config/constants.js';
import { removeUploadedFile } from '../middleware/upload.js';
import { Complaint } from '../models/Complaint.js';
import { ApiError } from '../utils/ApiError.js';
import {
  assignDepartment,
  createComplaint,
  findRelated,
  mergeComplaint,
  retainComplaint,
  serializeComplaint,
  serializeComplaintSummary,
  updateStatus,
} from '../services/complaint.service.js';

const isAdmin = (req) => req.user.role === ROLES.ADMIN;

/** Loads a complaint by Mongo id and enforces ownership for citizens. */
async function loadAccessible(req, filter) {
  const complaint = await Complaint.findOne(filter).populate(isAdmin(req) ? { path: 'citizenId', select: 'name email' } : []);
  if (!complaint) throw ApiError.notFound('Complaint not found');
  const ownerId = complaint.citizenId?._id ?? complaint.citizenId;
  if (!isAdmin(req) && ownerId.toString() !== req.user.id) {
    // Do not reveal that the complaint exists.
    throw ApiError.notFound('Complaint not found');
  }
  return complaint;
}

export async function submitComplaint(req, res) {
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : undefined;
  try {
    const { complaint, duplicates } = await createComplaint({ input: req.body, citizenId: req.user._id, imageUrl });
    res.status(201).json({ complaint: serializeComplaint(complaint), duplicates });
  } catch (error) {
    await removeUploadedFile(req.file);
    throw error;
  }
}

export async function listComplaints(req, res) {
  const { page, limit, status } = req.validatedQuery;
  const filter = isAdmin(req) ? {} : { citizenId: req.user._id };
  if (status) filter.status = status;
  const [items, total] = await Promise.all([
    Complaint.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Complaint.countDocuments(filter),
  ]);
  res.json({ items: items.map(serializeComplaintSummary), page, limit, total, pages: Math.ceil(total / limit) });
}

export async function getComplaint(req, res) {
  const complaint = await loadAccessible(req, { _id: req.params.id });
  const body = { complaint: serializeComplaint(complaint, { forAdmin: isAdmin(req) }) };
  if (isAdmin(req)) body.related = await findRelated(complaint);
  res.json(body);
}

export async function trackComplaint(req, res) {
  const complaint = await loadAccessible(req, { complaintId: req.params.complaintId });
  res.json({ complaint: serializeComplaint(complaint, { forAdmin: isAdmin(req) }) });
}

async function respondWithUpdated(res, complaint) {
  const fresh = await Complaint.findById(complaint._id).populate({ path: 'citizenId', select: 'name email' });
  res.json({ complaint: serializeComplaint(fresh, { forAdmin: true }), related: await findRelated(fresh) });
}

export async function changeStatus(req, res) {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) throw ApiError.notFound('Complaint not found');
  await updateStatus(complaint, req.body, req.user._id);
  await respondWithUpdated(res, complaint);
}

export async function changeDepartment(req, res) {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) throw ApiError.notFound('Complaint not found');
  await assignDepartment(complaint, req.body, req.user._id);
  await respondWithUpdated(res, complaint);
}

export async function merge(req, res) {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) throw ApiError.notFound('Complaint not found');
  await mergeComplaint(complaint, req.body.parentId, req.user._id);
  await respondWithUpdated(res, complaint);
}

export async function retain(req, res) {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) throw ApiError.notFound('Complaint not found');
  await retainComplaint(complaint, req.user._id);
  await respondWithUpdated(res, complaint);
}
