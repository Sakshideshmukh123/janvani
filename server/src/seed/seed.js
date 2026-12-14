/**
 * Development-only seed script: `npm run seed`
 * Creates demo accounts and demo complaints (all flagged isDemo: true).
 * Refuses to run in production. Re-running replaces previous demo records only.
 */
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { LOCALITIES } from '../config/localities.js';
import { Complaint } from '../models/Complaint.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { normalizePhone } from '../utils/phone.js';
import { analyzeWithKeywords } from '../services/ai/keywordEngine.js';
import { buildAnalysis } from '../services/ai/index.js';
import { toComplaintDocument } from '../services/complaint.service.js';
import { ensureDepartments } from '../services/department.service.js';
import { findDuplicateCandidates } from '../services/duplicate.service.js';
import { localityKey } from '../utils/text.js';
import { Counter, nextSequence } from '../models/Counter.js';
import { DEMO_CITIZENS, DEMO_COMPLAINTS } from './demoData.js';

const DAY_MS = 24 * 60 * 60 * 1000;

const STATUS_NOTES = {
  under_review: 'Complaint reviewed by ward office',
  assigned: 'Assigned to field team',
  in_progress: 'Field team has started work',
  resolved: 'Issue resolved and verified by ward officer',
  rejected: 'Outside municipal jurisdiction (private property)',
};

function requireSeedSecret(name) {
  const value = process.env[name];
  if (!value || value.length < 8) throw new Error(`${name} must be set (min 8 characters) in server/.env`);
  return value;
}

function demoCoordinates(locality, offset) {
  if (!offset) return null;
  const known = LOCALITIES.find((l) => l.name === locality);
  if (!known) return null;
  return { lat: known.center.lat + offset[0], lng: known.center.lng + offset[1] };
}

/** Spreads status changes between creation and now so timelines look like real handling. */
function buildHistory(createdAt, statusPath, citizenId, adminId) {
  const history = [{ status: 'submitted', note: 'Complaint submitted', changedBy: citizenId, changedByRole: 'citizen', at: createdAt }];
  const span = Date.now() - createdAt.getTime();
  statusPath.forEach((status, i) => {
    const at = new Date(createdAt.getTime() + (span * (i + 1)) / (statusPath.length + 1));
    history.push({ status, note: STATUS_NOTES[status], changedBy: adminId, changedByRole: 'admin', at });
  });
  return history;
}

async function upsertUser({ name, email, password, role, preferredLanguage, phone }) {
  await User.deleteOne({ email });
  return User.create({ name, email, password, role, preferredLanguage, phone, smsOptIn: Boolean(phone), isDemo: true });
}

/** Optional: SEED_ADMIN_PHONE gives the demo admin a number (opted in) so new-complaint alerts can be tried. */
function seedAdminPhone() {
  const raw = process.env.SEED_ADMIN_PHONE;
  if (!raw) return undefined;
  const phone = normalizePhone(raw);
  if (!phone) throw new Error('SEED_ADMIN_PHONE is not a valid mobile number');
  return phone;
}

async function seed() {
  if (env.isProduction) throw new Error('Refusing to seed demo data in production');

  await connectDatabase(env.mongoUri);
  await ensureDepartments();

  const demoUsers = await User.find({ isDemo: true }).select('_id');
  await Notification.deleteMany({ user: { $in: demoUsers.map((u) => u._id) } });
  await Complaint.deleteMany({ isDemo: true });
  // With no real complaints left, restart the ID sequence so demo IDs run from CS-YYYY-00001.
  if (!(await Complaint.exists({}))) await Counter.deleteMany({ _id: /^complaint-/ });

  const admin = await upsertUser({
    name: 'Ward Officer (Demo)',
    email: process.env.SEED_ADMIN_EMAIL || 'admin@civicsense.dev',
    password: requireSeedSecret('SEED_ADMIN_PASSWORD'),
    role: 'admin',
    preferredLanguage: 'en',
    phone: seedAdminPhone(),
  });
  const citizenPassword = requireSeedSecret('SEED_CITIZEN_PASSWORD');
  const citizens = [];
  for (const citizen of DEMO_CITIZENS) {
    citizens.push(await upsertUser({ ...citizen, password: citizenPassword, role: 'citizen' }));
  }

  // Insert oldest first so duplicate detection links newer reports to earlier ones, as it would live.
  const ordered = [...DEMO_COMPLAINTS].sort((a, b) => b.daysAgo - a.daysAgo);
  let created = 0;
  for (const item of ordered) {
    const createdAt = new Date(Date.now() - item.daysAgo * DAY_MS);
    const citizen = citizens[item.citizen];
    const coordinates = demoCoordinates(item.locality, item.offset);
    const input = {
      description: item.text,
      language: item.language,
      locality: item.locality,
      landmark: item.landmark,
      coordinates,
      inputMode: 'text',
    };

    const extraction = { facts: analyzeWithKeywords(item.text, { languageHint: item.language }), engine: 'keyword', model: null, fallbackReason: 'seed_data' };
    const context = { locality: item.locality, landmark: item.landmark || null, coordinates, hasPhoto: false };
    const preliminary = buildAnalysis(extraction, context);
    const duplicates = (
      await findDuplicateCandidates({
        category: preliminary.category,
        department: preliminary.department,
        localityKey: localityKey(item.locality),
        coordinates,
        description: item.text,
      })
    ).filter((dup) => dup.createdAt < createdAt);
    const analysis = buildAnalysis(extraction, { ...context, communityReports: duplicates.length });

    const history = buildHistory(createdAt, item.statusPath, citizen._id, admin._id);
    const finalStatus = history.at(-1).status;
    const year = createdAt.getFullYear();
    const complaintId = `CS-${year}-${String(await nextSequence(`complaint-${year}`)).padStart(5, '0')}`;

    const complaint = new Complaint({
      ...toComplaintDocument({ analysis, duplicates, input, citizenId: citizen._id }),
      complaintId,
      status: finalStatus,
      statusHistory: history,
      resolvedAt: finalStatus === 'resolved' ? history.at(-1).at : undefined,
      isDemo: true,
      createdAt,
      updatedAt: history.at(-1).at,
    });
    await complaint.save({ timestamps: false });

    if (item.statusPath.length) {
      await Notification.create({
        user: citizen._id,
        complaint: complaint._id,
        complaintId,
        type: 'status_changed',
        status: finalStatus,
        department: complaint.department ?? undefined,
        read: finalStatus === 'resolved',
        createdAt: history.at(-1).at,
      });
    }
    created += 1;
  }

  console.log(`Seeded ${created} demo complaints, 1 admin and ${citizens.length} citizens (all flagged as demo).`);
  console.log(`Admin login:   ${admin.email}  (password from SEED_ADMIN_PASSWORD)`);
  console.log(`Citizen login: ${citizens[0].email}  (password from SEED_CITIZEN_PASSWORD)`);
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
