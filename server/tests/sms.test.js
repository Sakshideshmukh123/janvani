/**
 * Unit tests for phone handling, message templates and the Twilio provider (fetch mocked),
 * plus delivery-log bookkeeping against a scratch database.
 */
import assert from 'node:assert/strict';
import { after, before, describe, it, mock } from 'node:test';

process.env.NODE_ENV = 'test';
process.env.SMS_PROVIDER = 'twilio';
process.env.TWILIO_ACCOUNT_SID = 'ACtest123';
process.env.TWILIO_AUTH_TOKEN = 'test-token';
process.env.TWILIO_FROM_NUMBER = '+15005550006';
process.env.TWILIO_MESSAGING_SERVICE_SID = '';
process.env.SMS_DEFAULT_COUNTRY_CODE = '+91';
process.env.APP_BASE_URL = 'https://civic.example';
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI_SMS || 'mongodb://127.0.0.1:27017/civicsense_test_sms';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-that-is-long-enough-for-testing-only';

const { normalizePhone, maskPhone } = await import('../src/utils/phone.js');
const { citizenMessage, adminNewComplaintMessage } = await import('../src/services/sms/templates.js');
const { twilioProvider } = await import('../src/services/sms/providers.js');
const { sendSms, flushSms } = await import('../src/services/sms/sms.service.js');
const { SmsLog } = await import('../src/models/SmsLog.js');
const { connectDatabase } = await import('../src/config/db.js');
const mongoose = (await import('mongoose')).default;

describe('phone numbers', () => {
  it('normalises common Indian formats to E.164', () => {
    assert.equal(normalizePhone('9876543210'), '+919876543210');
    assert.equal(normalizePhone('098765-43210'), '+919876543210');
    assert.equal(normalizePhone('+91 98765 43210'), '+919876543210');
    assert.equal(normalizePhone('0091 98765 43210'), '+919876543210');
    assert.equal(normalizePhone('+1 415 555 0100'), '+14155550100');
  });

  it('rejects numbers that cannot be mobiles', () => {
    for (const bad of ['', '12345', '1234567890', 'abc', '+0123456789', '98765432101234567']) {
      assert.equal(normalizePhone(bad), null, bad);
    }
  });

  it('masks numbers for display', () => {
    assert.equal(maskPhone('+919876543210'), '+91******3210');
  });
});

describe('message templates', () => {
  const complaint = {
    _id: 'abc123',
    complaintId: 'CS-2026-00042',
    department: 'water_sewerage',
    priority: 'P1',
    status: 'in_progress',
    category: 'water_leakage',
    locality: 'Kothrud',
    safetyRisk: 'high',
  };

  it('writes citizen messages in Marathi, Hindi and English', () => {
    assert.match(citizenMessage('submitted', complaint, 'mr'), /तक्रार CS-2026-00042 प्राप्त झाली/);
    assert.match(citizenMessage('submitted', complaint, 'hi'), /शिकायत CS-2026-00042 प्राप्त हुई/);
    const en = citizenMessage('submitted', complaint, 'en');
    assert.match(en, /Complaint CS-2026-00042 received/);
    assert.match(en, /https:\/\/civic\.example\/citizen\/complaints\/CS-2026-00042/);
    assert.match(citizenMessage('status_changed', complaint, 'mr', 'काम सुरू केले'), /काम सुरू.*काम सुरू केले/);
    assert.match(citizenMessage('merged', complaint, 'en', 'CS-2026-00001'), /combined with CS-2026-00001/);
  });

  it('falls back to English for unknown languages and trims long notes', () => {
    assert.match(citizenMessage('department_assigned', complaint, 'xx'), /assigned to/);
    const long = citizenMessage('status_changed', complaint, 'en', 'x'.repeat(400));
    assert.ok(long.length < 250);
  });

  it('flags safety hazards in admin alerts', () => {
    const alert = adminNewComplaintMessage(complaint);
    assert.match(alert, /P1 Critical complaint CS-2026-00042/);
    assert.match(alert, /SAFETY HAZARD/);
    assert.match(alert, /\/admin\/complaints\/abc123/);
  });
});

describe('twilio provider', () => {
  it('posts the message with basic auth and returns the message SID', async () => {
    const fetchMock = mock.method(globalThis, 'fetch', async () =>
      new Response(JSON.stringify({ sid: 'SM123' }), { status: 201 }),
    );
    try {
      const result = await twilioProvider.send({ to: '+919876543210', body: 'Hello' });
      assert.deepEqual(result, { status: 'sent', providerMessageId: 'SM123' });
      const [url, init] = fetchMock.mock.calls[0].arguments;
      assert.equal(url, 'https://api.twilio.com/2010-04-01/Accounts/ACtest123/Messages.json');
      assert.equal(init.headers.Authorization, `Basic ${Buffer.from('ACtest123:test-token').toString('base64')}`);
      assert.equal(init.body.get('To'), '+919876543210');
      assert.equal(init.body.get('From'), '+15005550006');
      assert.equal(init.body.get('Body'), 'Hello');
    } finally {
      fetchMock.mock.restore();
    }
  });

  it('surfaces Twilio errors', async () => {
    const fetchMock = mock.method(globalThis, 'fetch', async () =>
      new Response(JSON.stringify({ code: 21608, message: 'The number is unverified' }), { status: 400 }),
    );
    try {
      await assert.rejects(twilioProvider.send({ to: '+919876543210', body: 'Hello' }), /21608.*unverified/);
    } finally {
      fetchMock.mock.restore();
    }
  });
});

describe('delivery log', () => {
  before(async () => {
    await connectDatabase(process.env.MONGODB_URI);
    await mongoose.connection.dropDatabase();
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('records sent messages with the provider id', async () => {
    const fetchMock = mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ sid: 'SM999' }), { status: 201 }));
    try {
      const log = await sendSms({ to: '+919876543210', body: 'Hi', recipientRole: 'citizen', type: 'test' });
      assert.equal(log.status, 'queued');
      await flushSms();
      const saved = await SmsLog.findById(log._id).lean();
      assert.equal(saved.status, 'sent');
      assert.equal(saved.providerMessageId, 'SM999');
    } finally {
      fetchMock.mock.restore();
    }
  });

  it('records failures without throwing', async () => {
    const fetchMock = mock.method(globalThis, 'fetch', async () => {
      throw new Error('network down');
    });
    const warn = mock.method(console, 'warn', () => {});
    try {
      const log = await sendSms({ to: '+919876543210', body: 'Hi', recipientRole: 'admin', type: 'test' });
      await flushSms();
      const saved = await SmsLog.findById(log._id).lean();
      assert.equal(saved.status, 'failed');
      assert.match(saved.error, /network down/);
    } finally {
      fetchMock.mock.restore();
      warn.mock.restore();
    }
  });
});
