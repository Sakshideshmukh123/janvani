import { Notification } from '../models/Notification.js';
import { smsCitizen } from './sms/sms.service.js';

/**
 * Notifies the citizen who filed the complaint: always in-app, and by text message
 * when they have saved a mobile number and opted in.
 */
export async function notifyCitizen(complaint, type, extra = {}) {
  await Notification.create({
    user: complaint.citizenId,
    complaint: complaint._id,
    complaintId: complaint.complaintId,
    type,
    status: complaint.status,
    department: complaint.department ?? undefined,
    ...extra,
  });
  await smsCitizen(complaint, type, extra.note);
}
