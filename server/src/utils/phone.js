import { env } from '../config/env.js';

const E164 = /^\+[1-9]\d{7,14}$/;

/**
 * Normalises a phone number to E.164.
 * Accepts "+91 98765 43210", "098765-43210" or a bare 10-digit Indian mobile ("9876543210").
 * Returns null when the input cannot be a valid number.
 */
export function normalizePhone(input) {
  if (input == null) return null;
  const raw = String(input).trim();
  if (!raw) return null;
  const hasPlus = raw.startsWith('+');
  let digits = raw.replace(/\D/g, '');
  if (hasPlus) return E164.test(`+${digits}`) ? `+${digits}` : null;

  if (digits.startsWith('00')) return normalizePhone(`+${digits.slice(2)}`);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10) {
    const candidate = `${env.sms.defaultCountryCode}${digits}`;
    // Indian mobile numbers start with 6-9.
    if (env.sms.defaultCountryCode === '+91' && !/^[6-9]/.test(digits)) return null;
    return E164.test(candidate) ? candidate : null;
  }
  return null;
}

/** "+919876543210" -> "+91******3210" for logs and admin views. */
export function maskPhone(phone) {
  if (!phone) return null;
  const visibleStart = phone.startsWith('+91') ? 3 : Math.min(3, phone.length - 4);
  return `${phone.slice(0, visibleStart)}${'*'.repeat(Math.max(0, phone.length - visibleStart - 4))}${phone.slice(-4)}`;
}
