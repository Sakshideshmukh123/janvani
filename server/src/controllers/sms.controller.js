import { env } from '../config/env.js';
import { SmsLog } from '../models/SmsLog.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { maskPhone } from '../utils/phone.js';
import { sendSms, serializeSmsLog } from '../services/sms/sms.service.js';

export async function smsStatus(_req, res) {
  const optedIn = await User.aggregate([
    { $match: { smsOptIn: true, phone: { $exists: true, $ne: null } } },
    { $group: { _id: '$role', count: { $sum: 1 } } },
  ]);
  const counts = Object.fromEntries(optedIn.map((row) => [row._id, row.count]));
  res.json({
    provider: env.sms.provider,
    adminNotify: env.sms.adminNotify,
    optedIn: { citizen: counts.citizen ?? 0, admin: counts.admin ?? 0 },
  });
}

export async function listSmsLog(req, res) {
  const { page, limit, complaint, status } = req.validatedQuery;
  const filter = {};
  if (complaint) filter.complaint = complaint;
  if (status) filter.status = status;
  const [items, total] = await Promise.all([
    SmsLog.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    SmsLog.countDocuments(filter),
  ]);
  res.json({ items: items.map(serializeSmsLog), total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}

/** Sends a test message to the signed-in admin's own number, so delivery can be checked end to end. */
export async function sendTestSms(req, res) {
  if (env.sms.provider === 'none') throw ApiError.badRequest('Text messages are turned off (SMS_PROVIDER=none)');
  const admin = await User.findById(req.user.id).select('phone');
  if (!admin?.phone) throw ApiError.badRequest('Save your mobile number first');
  const log = await sendSms({
    to: admin.phone,
    body: 'CivicSense: test message. SMS alerts are working.',
    recipientRole: 'admin',
    user: admin._id,
    type: 'test',
  });
  res.status(202).json({ message: `Test message queued to ${maskPhone(admin.phone)}`, log: serializeSmsLog(log) });
}
