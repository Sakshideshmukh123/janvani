import { z } from 'zod';

const emptyToUndefined = (value) => (value === '' ? undefined : value);

export const smsLogQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  complaint: z.preprocess(emptyToUndefined, z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid complaint id').optional()),
  status: z.preprocess(emptyToUndefined, z.enum(['queued', 'sent', 'simulated', 'failed']).optional()),
});
