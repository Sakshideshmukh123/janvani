import { env } from '../../config/env.js';
import { ROLES } from '../../config/constants.js';
import { SmsLog } from '../../models/SmsLog.js';
import { User } from '../../models/User.js';
import { maskPhone } from '../../utils/phone.js';
import { activeProvider } from './providers.js';
import { adminNewComplaintMessage, citizenMessage } from './templates.js';

const pending = new Set();

/**
 * Records the message, then delivers it in the background so a slow SMS provider never delays the
 * citizen's request. The outcome (sent / simulated / failed) is written back to the log.
 * Returns the log entry, or null when SMS is disabled.
 */
export async function sendSms({ to, body, recipientRole, user, complaint, type, language = 'en' }) {
  const provider = activeProvider();
  if (!provider || !to) return null;

  const log = await SmsLog.create({
    to,
    body,
    recipientRole,
    user: user?._id ?? user,
    complaint: complaint?._id,
    complaintId: complaint?.complaintId,
    type,
    language,
    provider: provider.name,
  });

  const delivery = provider
    .send({ to, body })
    .then((result) => SmsLog.updateOne({ _id: log._id }, { $set: result }))
    .catch((error) => {
      console.warn(`[sms] delivery to ${maskPhone(to)} failed: ${error.message}`);
      return SmsLog.updateOne({ _id: log._id }, { $set: { status: 'failed', error: error.message.slice(0, 500) } });
    })
    .finally(() => pending.delete(delivery));
  pending.add(delivery);
  return log;
}

/** Resolves when all in-flight deliveries have finished (used by tests and graceful shutdown). */
export function flushSms() {
  return Promise.allSettled([...pending]);
}

/** Texts the complaint's citizen if they have a number and have opted in. Never throws. */
export async function smsCitizen(complaint, type, extra) {
  try {
    const citizen = await User.findById(complaint.citizenId?._id ?? complaint.citizenId)
      .select('phone smsOptIn preferredLanguage')
      .lean();
    if (!citizen?.phone || !citizen.smsOptIn) return null;
    const language = citizen.preferredLanguage ?? 'en';
    return await sendSms({
      to: citizen.phone,
      body: citizenMessage(type, complaint, language, extra),
      recipientRole: ROLES.CITIZEN,
      user: citizen._id,
      complaint,
      type,
      language,
    });
  } catch (error) {
    console.warn('[sms] could not text citizen:', error.message);
    return null;
  }
}

function shouldAlertAdmins(priority) {
  const rule = env.sms.adminNotify;
  if (rule === 'none') return false;
  if (rule === 'p1') return priority === 'P1';
  if (rule === 'p2') return priority === 'P1' || priority === 'P2';
  return true;
}

/** Alerts every opted-in administrator about a new complaint (filtered by SMS_ADMIN_NOTIFY). Never throws. */
export async function smsAdminsNewComplaint(complaint) {
  try {
    if (!shouldAlertAdmins(complaint.priority)) return [];
    const admins = await User.find({ role: ROLES.ADMIN, smsOptIn: true, phone: { $exists: true, $ne: null } })
      .select('phone')
      .lean();
    const body = adminNewComplaintMessage(complaint);
    return await Promise.all(
      admins.map((admin) =>
        sendSms({ to: admin.phone, body, recipientRole: ROLES.ADMIN, user: admin._id, complaint, type: 'admin_new_complaint' }),
      ),
    );
  } catch (error) {
    console.warn('[sms] could not alert admins:', error.message);
    return [];
  }
}

export function serializeSmsLog(entry) {
  return {
    id: entry._id.toString(),
    to: maskPhone(entry.to),
    recipientRole: entry.recipientRole,
    complaintId: entry.complaintId ?? null,
    complaint: entry.complaint?.toString() ?? null,
    type: entry.type,
    language: entry.language,
    body: entry.body,
    provider: entry.provider,
    status: entry.status,
    error: entry.error ?? null,
    createdAt: entry.createdAt,
  };
}
