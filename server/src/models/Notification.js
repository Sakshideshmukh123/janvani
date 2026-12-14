import mongoose from 'mongoose';
import { STATUSES } from '../config/constants.js';

/**
 * In-app notification for a citizen. Stored as structured data (type + params)
 * so the client can render it in the reader's language.
 */
const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    complaint: { type: mongoose.Schema.Types.ObjectId, ref: 'Complaint', required: true },
    complaintId: { type: String, required: true },
    type: { type: String, enum: ['submitted', 'status_changed', 'department_assigned', 'merged'], required: true },
    status: { type: String, enum: STATUSES },
    department: { type: String },
    note: { type: String, maxlength: 500 },
    read: { type: Boolean, default: false },
  },
  { timestamps: true },
);

notificationSchema.index({ user: 1, read: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
