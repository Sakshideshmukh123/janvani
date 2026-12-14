import mongoose from 'mongoose';

/**
 * Every text message CivicSense tries to send, with its outcome.
 * status:
 *   queued     – recorded, delivery in progress
 *   sent       – accepted by the SMS provider (Twilio)
 *   simulated  – development "console" provider: logged only, NOT delivered
 *   failed     – provider rejected it or the request failed (see error)
 */
const smsLogSchema = new mongoose.Schema(
  {
    to: { type: String, required: true },
    recipientRole: { type: String, enum: ['citizen', 'admin'], required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    complaint: { type: mongoose.Schema.Types.ObjectId, ref: 'Complaint' },
    complaintId: { type: String },
    type: {
      type: String,
      enum: ['submitted', 'status_changed', 'department_assigned', 'merged', 'admin_new_complaint', 'test'],
      required: true,
    },
    language: { type: String, enum: ['en', 'mr', 'hi'], default: 'en' },
    body: { type: String, required: true, maxlength: 1000 },
    provider: { type: String, enum: ['twilio', 'console'], required: true },
    status: { type: String, enum: ['queued', 'sent', 'simulated', 'failed'], default: 'queued' },
    providerMessageId: { type: String },
    error: { type: String, maxlength: 500 },
  },
  { timestamps: true },
);

smsLogSchema.index({ createdAt: -1 });
smsLogSchema.index({ complaint: 1, createdAt: -1 });
smsLogSchema.index({ user: 1, createdAt: -1 });

export const SmsLog = mongoose.model('SmsLog', smsLogSchema);
