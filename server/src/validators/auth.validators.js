import { z } from 'zod';
import { LANGUAGES } from '../config/constants.js';
import { normalizePhone } from '../utils/phone.js';

// An empty string clears the number; anything else must normalise to E.164.
const phone = z
  .string()
  .trim()
  .max(20)
  .transform((value, ctx) => {
    if (!value) return null;
    const normalized = normalizePhone(value);
    if (!normalized) {
      ctx.addIssue({ code: 'custom', message: 'Enter a valid mobile number, e.g. 98765 43210 or +91 98765 43210' });
      return z.NEVER;
    }
    return normalized;
  });

const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(120);

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters')
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/[0-9]/, 'Password must contain a number'),
  preferredLanguage: z.enum(LANGUAGES).default('en'),
  phone: phone.nullish(),
  smsOptIn: z.boolean().default(false),
}).refine((body) => !body.smsOptIn || body.phone, {
  message: 'Add a mobile number to receive text messages',
  path: ['phone'],
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required').max(72),
});

export const updatePreferencesSchema = z
  .object({
    preferredLanguage: z.enum(LANGUAGES).optional(),
    phone: phone.nullable().optional(),
    smsOptIn: z.boolean().optional(),
  })
  .refine((body) => Object.keys(body).length > 0, { message: 'Nothing to update' });
