import 'dotenv/config';

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function int(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) throw new Error(`Environment variable ${name} must be an integer`);
  return parsed;
}

const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret = required('JWT_SECRET');
if (nodeEnv === 'production' && jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters in production');
}

function oneOf(name, allowed, fallback) {
  const value = (process.env[name] || fallback).trim().toLowerCase();
  if (!allowed.includes(value)) throw new Error(`${name} must be one of: ${allowed.join(', ')}`);
  return value;
}

const smsProvider = oneOf('SMS_PROVIDER', ['twilio', 'console', 'none'], nodeEnv === 'production' ? 'none' : 'console');
const smsAdminNotify = oneOf('SMS_ADMIN_NOTIFY', ['all', 'p2', 'p1', 'none'], 'all');
if (smsProvider === 'twilio') {
  const missing = ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN'].filter((key) => !process.env[key]);
  if (!process.env.TWILIO_FROM_NUMBER && !process.env.TWILIO_MESSAGING_SERVICE_SID) {
    missing.push('TWILIO_FROM_NUMBER or TWILIO_MESSAGING_SERVICE_SID');
  }
  if (missing.length) throw new Error(`SMS_PROVIDER=twilio requires: ${missing.join(', ')}`);
}

export const env = Object.freeze({
  nodeEnv,
  isProduction: nodeEnv === 'production',
  isTest: nodeEnv === 'test',
  port: int('PORT', 5000),
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  mongoUri: required('MONGODB_URI'),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  gemini: {
    apiKey: process.env.GEMINI_API_KEY || '',
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    timeoutMs: int('GEMINI_TIMEOUT_MS', 10000),
  },
  escalationHours: {
    P1: int('ESCALATION_P1_HOURS', 24),
    P2: int('ESCALATION_P2_HOURS', 120),
  },
  duplicate: {
    windowDays: int('DUPLICATE_WINDOW_DAYS', 14),
    radiusMeters: int('DUPLICATE_RADIUS_METERS', 400),
  },
  maxUploadBytes: int('MAX_UPLOAD_MB', 5) * 1024 * 1024,
  appBaseUrl: (process.env.APP_BASE_URL || 'http://localhost:5173').replace(/\/$/, ''),
  sms: {
    // twilio = real delivery; console = development simulation (logged, never delivered); none = off
    provider: smsProvider,
    // Which new complaints trigger an admin alert: all | P2 (P1+P2) | P1 | none
    adminNotify: smsAdminNotify,
    defaultCountryCode: process.env.SMS_DEFAULT_COUNTRY_CODE || '+91',
    timeoutMs: int('SMS_TIMEOUT_MS', 10000),
    twilio: {
      accountSid: process.env.TWILIO_ACCOUNT_SID || '',
      authToken: process.env.TWILIO_AUTH_TOKEN || '',
      from: process.env.TWILIO_FROM_NUMBER || '',
      messagingServiceSid: process.env.TWILIO_MESSAGING_SERVICE_SID || '',
    },
  },
});
