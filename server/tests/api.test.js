/**
 * End-to-end API tests against a real MongoDB test database (civicsense_test by default).
 * Uses the real app and the keyword engine (Gemini is disabled for determinism).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';

process.env.NODE_ENV = 'test';
process.env.GEMINI_API_KEY = '';
// Never send real texts from tests, whatever the local .env says.
process.env.SMS_PROVIDER = 'console';
process.env.SMS_ADMIN_NOTIFY = 'all';
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/civicsense_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-that-is-long-enough-for-testing-only';

const { createApp } = await import('../src/app.js');
const { connectDatabase } = await import('../src/config/db.js');
const { ensureDepartments } = await import('../src/services/department.service.js');
const { User } = await import('../src/models/User.js');
const { flushSms } = await import('../src/services/sms/sms.service.js');
const mongoose = (await import('mongoose')).default;

let server;
let baseUrl;
let citizenToken;
let otherCitizenToken;
let adminToken;
const uploadedFiles = [];

async function api(method, path, { token, body, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${path}`, { method, headers, body: payload });
  const json = await res.json().catch(() => null);
  return { status: res.status, body: json };
}

// Smallest valid PNG (1x1 transparent pixel).
const PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

before(async () => {
  await connectDatabase(process.env.MONGODB_URI);
  await mongoose.connection.dropDatabase();
  await ensureDepartments();
  await User.create({ name: 'Test Admin', email: 'admin@test.dev', password: 'AdminPass123', role: 'admin' });
  server = createApp().listen(0);
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  server?.close();
  const { UPLOAD_DIR } = await import('../src/middleware/upload.js');
  await Promise.all(uploadedFiles.map((url) => fs.unlink(path.join(UPLOAD_DIR, path.basename(url))).catch(() => {})));
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe('authentication', () => {
  it('registers a citizen and never returns the password', async () => {
    const res = await api('POST', '/auth/register', {
      body: { name: 'Asha', email: 'asha@test.dev', password: 'Password123', preferredLanguage: 'mr' },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'citizen');
    assert.equal(res.body.user.password, undefined);
    citizenToken = res.body.token;

    const other = await api('POST', '/auth/register', {
      body: { name: 'Ravi', email: 'ravi@test.dev', password: 'Password123' },
    });
    otherCitizenToken = other.body.token;
  });

  it('stores a bcrypt hash, not the plain password', async () => {
    const user = await User.findOne({ email: 'asha@test.dev' }).select('+password').lean();
    assert.match(user.password, /^\$2[aby]\$/);
  });

  it('cannot self-register as admin', async () => {
    const res = await api('POST', '/auth/register', {
      body: { name: 'Eve', email: 'eve@test.dev', password: 'Password123', role: 'admin' },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'citizen');
  });

  it('rejects duplicate emails and weak passwords', async () => {
    const dup = await api('POST', '/auth/register', { body: { name: 'Asha', email: 'asha@test.dev', password: 'Password123' } });
    assert.equal(dup.status, 409);
    const weak = await api('POST', '/auth/register', { body: { name: 'Bob', email: 'bob@test.dev', password: 'short' } });
    assert.equal(weak.status, 400);
  });

  it('logs in admin and rejects wrong passwords', async () => {
    const bad = await api('POST', '/auth/login', { body: { email: 'admin@test.dev', password: 'wrong-pass' } });
    assert.equal(bad.status, 401);
    const ok = await api('POST', '/auth/login', { body: { email: 'admin@test.dev', password: 'AdminPass123' } });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.user.role, 'admin');
    adminToken = ok.body.token;
  });

  it('protects routes and enforces roles', async () => {
    assert.equal((await api('GET', '/complaints')).status, 401);
    assert.equal((await api('GET', '/admin/dashboard', { token: citizenToken })).status, 403);
    assert.equal((await api('GET', '/complaints', { token: 'not-a-jwt' })).status, 401);
  });
});

describe('complaint lifecycle', () => {
  let first;
  let second;

  it('previews AI analysis without saving', async () => {
    const res = await api('POST', '/ai/analyze-complaint', {
      token: citizenToken,
      body: { description: 'पाण्याची पाईपलाईन फुटली आहे आणि रस्त्यावर पाणी वाहत आहे.', language: 'mr', locality: 'Kothrud' },
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.analysis.department, 'water_sewerage');
    assert.equal(res.body.analysis.language, 'mr');
    assert.equal(res.body.analysis.explanation.engine, 'keyword');
    assert.ok(res.body.analysis.explanation.priority.factors.length > 0);
    const list = await api('GET', '/complaints', { token: citizenToken });
    assert.equal(list.body.total, 0);
  });

  it('validates submissions', async () => {
    const form = new FormData();
    form.append('description', 'short');
    form.append('locality', '');
    const res = await api('POST', '/complaints', { token: citizenToken, form });
    assert.equal(res.status, 400);
    assert.ok(res.body.error.details.length >= 2);
  });

  it('rejects non-image uploads even with an image mime type', async () => {
    const form = new FormData();
    form.append('description', 'Garbage has been lying near the school for three days.');
    form.append('locality', 'Kasba Peth');
    form.append('photo', new Blob(['not really a png'], { type: 'image/png' }), 'fake.png');
    const res = await api('POST', '/complaints', { token: citizenToken, form });
    assert.equal(res.status, 400);
  });

  it('submits a complaint with photo and pin, returning a receipt', async () => {
    const form = new FormData();
    form.append('description', 'Garbage has been lying near the school for three days.');
    form.append('language', 'en');
    form.append('locality', 'Kasba Peth');
    form.append('lat', '18.5196');
    form.append('lng', '73.8553');
    form.append('photo', new Blob([PNG_BYTES], { type: 'image/png' }), 'photo.png');
    const res = await api('POST', '/complaints', { token: citizenToken, form });
    assert.equal(res.status, 201);
    first = res.body.complaint;
    assert.match(first.complaintId, /^CS-\d{4}-\d{5}$/);
    assert.equal(first.department, 'solid_waste');
    assert.equal(first.priority, 'P2');
    assert.equal(first.status, 'submitted');
    assert.equal(first.expectedResolution.guaranteed, false);
    assert.match(first.imageUrl, /^\/uploads\/.+\.png$/);
    uploadedFiles.push(first.imageUrl);
    assert.deepEqual(first.coordinates, { lat: 18.5196, lng: 73.8553 });
  });

  it('detects a similar complaint in the same area without discarding it', async () => {
    const form = new FormData();
    form.append('description', 'आमच्या शाळेजवळ कचऱ्याचा ढीग पडून आहे.');
    form.append('language', 'mr');
    form.append('locality', 'kasba peth ');
    const res = await api('POST', '/complaints', { token: otherCitizenToken, form });
    assert.equal(res.status, 201);
    second = res.body.complaint;
    assert.equal(second.duplicateStatus, 'suspected');
    assert.equal(second.duplicateReferences[0].complaintId, first.complaintId);
    assert.ok(second.aiExplanation.priority.factors.some((f) => f.factor === 'community_reports'));
  });

  it('lets citizens track only their own complaints', async () => {
    const own = await api('GET', `/complaints/track/${first.complaintId.toLowerCase()}`, { token: citizenToken });
    assert.equal(own.status, 200);
    assert.equal(own.body.complaint.complaintId, first.complaintId);
    const foreign = await api('GET', `/complaints/track/${first.complaintId}`, { token: otherCitizenToken });
    assert.equal(foreign.status, 404);
    const badId = await api('GET', '/complaints/track/hello', { token: citizenToken });
    assert.equal(badId.status, 400);
  });

  it('enforces the status workflow and keeps a timestamped history', async () => {
    const skip = await api('PATCH', `/complaints/${first.id}/status`, { token: adminToken, body: { status: 'resolved' } });
    assert.equal(skip.status, 400);

    const citizenTry = await api('PATCH', `/complaints/${first.id}/status`, { token: citizenToken, body: { status: 'under_review' } });
    assert.equal(citizenTry.status, 403);

    for (const status of ['under_review', 'assigned', 'in_progress']) {
      const res = await api('PATCH', `/complaints/${first.id}/status`, { token: adminToken, body: { status, note: `to ${status}` } });
      assert.equal(res.status, 200, JSON.stringify(res.body));
    }
    const res = await api('GET', `/complaints/${first.id}`, { token: citizenToken });
    assert.deepEqual(res.body.complaint.statusHistory.map((h) => h.status), ['submitted', 'under_review', 'assigned', 'in_progress']);
    assert.ok(res.body.complaint.statusHistory.every((h) => h.at));
  });

  it('merges a duplicate and keeps it in step with the primary complaint', async () => {
    const merged = await api('POST', `/complaints/${second.id}/merge`, { token: adminToken, body: { parentId: first.id } });
    assert.equal(merged.status, 200);
    assert.equal(merged.body.complaint.duplicateStatus, 'merged');
    assert.equal(merged.body.complaint.mergedIntoComplaintId, first.complaintId);

    await api('PATCH', `/complaints/${first.id}/status`, { token: adminToken, body: { status: 'resolved' } });
    const child = await api('GET', `/complaints/${second.id}`, { token: otherCitizenToken });
    assert.equal(child.body.complaint.status, 'resolved');
  });

  it('notifies the citizen of status changes', async () => {
    const res = await api('GET', '/notifications', { token: citizenToken });
    assert.ok(res.body.items.some((n) => n.type === 'status_changed' && n.status === 'resolved'));
    assert.ok(res.body.unread > 0);
  });

  it('reassigns departments for manual-review complaints', async () => {
    const form = new FormData();
    form.append('description', 'Loud music from a hall in our lane every night.');
    form.append('locality', 'Baner');
    const created = await api('POST', '/complaints', { token: citizenToken, form });
    assert.equal(created.body.complaint.needsManualReview, true);
    const res = await api('PATCH', `/complaints/${created.body.complaint.id}/department`, {
      token: adminToken,
      body: { department: 'public_health' },
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.complaint.department, 'public_health');
    assert.equal(res.body.complaint.status, 'assigned');
    assert.equal(res.body.complaint.needsManualReview, false);
  });
});

describe('admin views', () => {
  it('returns dashboard statistics', async () => {
    const res = await api('GET', '/admin/dashboard', { token: adminToken });
    assert.equal(res.status, 200);
    assert.equal(res.body.summary.total, 3);
    assert.equal(res.body.weeklyTrend.length, 8);
    assert.ok(Array.isArray(res.body.recent));
  });

  it('filters, searches and paginates complaints', async () => {
    const res = await api('GET', '/admin/complaints?department=solid_waste&limit=1', { token: adminToken });
    assert.equal(res.status, 200);
    assert.equal(res.body.items.length, 1);
    assert.equal(res.body.total, 2);
    const search = await api('GET', '/admin/complaints?search=music', { token: adminToken });
    assert.equal(search.body.total, 1);
    const invalid = await api('GET', '/admin/complaints?priority=P9', { token: adminToken });
    assert.equal(invalid.status, 400);
  });

  it('returns departments, analytics and map data', async () => {
    const departments = await api('GET', '/admin/departments', { token: adminToken });
    assert.equal(departments.body.departments.length, 5);
    const analytics = await api('GET', '/admin/analytics', { token: adminToken });
    assert.equal(analytics.status, 200);
    const map = await api('GET', '/admin/map?status=all', { token: adminToken });
    assert.equal(map.body.markers.length, 1);
  });

  it('deactivating a department sends new complaints to manual review', async () => {
    const departments = await api('GET', '/admin/departments', { token: adminToken });
    const electrical = departments.body.departments.find((d) => d.code === 'electrical');
    const res = await api('PATCH', `/admin/departments/${electrical.id}`, { token: adminToken, body: { active: false } });
    assert.equal(res.status, 200);
    const preview = await api('POST', '/ai/analyze-complaint', {
      token: citizenToken,
      body: { description: 'Street light not working for a week', locality: 'Warje' },
    });
    assert.equal(preview.body.analysis.needsManualReview, true);
  });
});

describe('text messages', () => {
  let smsCitizenToken;
  let complaint;

  const smsLog = async (query) => {
    await flushSms();
    return api('GET', `/admin/sms/log?${new URLSearchParams(query)}`, { token: adminToken });
  };

  it('validates mobile numbers and requires one for opting in', async () => {
    const bad = await api('POST', '/auth/register', {
      body: { name: 'Bad Phone', email: 'badphone@test.dev', password: 'Password123', phone: '12345' },
    });
    assert.equal(bad.status, 400);
    const noPhone = await api('POST', '/auth/register', {
      body: { name: 'No Phone', email: 'nophone@test.dev', password: 'Password123', smsOptIn: true },
    });
    assert.equal(noPhone.status, 400);
  });

  it('registers a citizen with a normalised number and opt-in', async () => {
    const res = await api('POST', '/auth/register', {
      body: { name: 'Meera', email: 'meera@test.dev', password: 'Password123', preferredLanguage: 'mr', phone: '098765 43210', smsOptIn: true },
    });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.user.phone, '+919876543210');
    assert.equal(res.body.user.smsOptIn, true);
    smsCitizenToken = res.body.token;
  });

  it('lets an admin save a number and opt in to alerts', async () => {
    const res = await api('PATCH', '/auth/me/preferences', { token: adminToken, body: { phone: '+91 91234 56789', smsOptIn: true } });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.user.phone, '+919123456789');
    const status = await api('GET', '/admin/sms', { token: adminToken });
    assert.equal(status.body.provider, 'console');
    assert.deepEqual(status.body.optedIn, { citizen: 1, admin: 1 });
  });

  it('texts the citizen in their language and alerts opted-in admins on submission', async () => {
    const form = new FormData();
    form.append('description', 'रस्त्यावरील पथदिवा बंद आहे, रात्री अंधार असतो.');
    form.append('language', 'mr');
    form.append('locality', 'Aundh');
    const res = await api('POST', '/complaints', { token: smsCitizenToken, form });
    assert.equal(res.status, 201);
    complaint = res.body.complaint;

    const log = await smsLog({ complaint: complaint.id });
    assert.equal(log.status, 200);
    assert.equal(log.body.total, 2);
    const citizenSms = log.body.items.find((m) => m.recipientRole === 'citizen');
    const adminSms = log.body.items.find((m) => m.recipientRole === 'admin');
    assert.equal(citizenSms.type, 'submitted');
    assert.equal(citizenSms.language, 'mr');
    assert.match(citizenSms.body, new RegExp(`तक्रार ${complaint.complaintId} प्राप्त`));
    assert.equal(citizenSms.status, 'simulated');
    assert.equal(citizenSms.to, '+91******3210');
    assert.equal(adminSms.type, 'admin_new_complaint');
    assert.match(adminSms.body, new RegExp(complaint.complaintId));
    assert.match(adminSms.body, new RegExp(`/admin/complaints/${complaint.id}`));
  });

  it('texts the citizen when the status changes', async () => {
    const res = await api('PATCH', `/complaints/${complaint.id}/status`, {
      token: adminToken,
      body: { status: 'under_review', note: 'Inspector visiting today' },
    });
    assert.equal(res.status, 200);
    const log = await smsLog({ complaint: complaint.id });
    const update = log.body.items.find((m) => m.type === 'status_changed');
    assert.ok(update);
    assert.match(update.body, /तपासणी सुरू/);
    assert.match(update.body, /Inspector visiting today/);
  });

  it('does not text citizens who have not opted in', async () => {
    const form = new FormData();
    form.append('description', 'Garbage bins overflowing near the bus stop for two days.');
    form.append('locality', 'Aundh');
    const res = await api('POST', '/complaints', { token: citizenToken, form });
    const log = await smsLog({ complaint: res.body.complaint.id });
    assert.deepEqual(log.body.items.map((m) => m.recipientRole), ['admin']);
  });

  it('turns text messages off when the number is removed', async () => {
    const res = await api('PATCH', '/auth/me/preferences', { token: smsCitizenToken, body: { phone: '' } });
    assert.equal(res.status, 200);
    assert.equal(res.body.user.phone, null);
    assert.equal(res.body.user.smsOptIn, false);
    const optIn = await api('PATCH', '/auth/me/preferences', { token: smsCitizenToken, body: { smsOptIn: true } });
    assert.equal(optIn.status, 400);
    const empty = await api('PATCH', '/auth/me/preferences', { token: smsCitizenToken, body: {} });
    assert.equal(empty.status, 400);
  });

  it('keeps the SMS log and test message admin-only', async () => {
    const citizen = await api('GET', '/admin/sms/log', { token: citizenToken });
    assert.equal(citizen.status, 403);
    const test = await api('POST', '/admin/sms/test', { token: adminToken });
    assert.equal(test.status, 202);
    const log = await smsLog({ status: 'simulated' });
    assert.ok(log.body.items.some((m) => m.type === 'test'));
  });
});
