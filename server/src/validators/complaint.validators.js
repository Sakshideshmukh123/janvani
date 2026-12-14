import { z } from 'zod';
import { LANGUAGES, PRIORITIES, STATUSES } from '../config/constants.js';
import { DEPARTMENT_CODES } from '../config/departments.js';

const emptyToUndefined = (value) => (value === '' || value === null ? undefined : value);
const optionalNumber = (min, max) => z.preprocess(emptyToUndefined, z.coerce.number().min(min).max(max).optional());
const optionalText = (max) => z.preprocess(emptyToUndefined, z.string().trim().max(max).optional());

/** Fields shared by the analysis preview and the actual submission. */
const draftFields = {
  description: z
    .string()
    .trim()
    .min(10, 'Please describe the problem in at least 10 characters')
    .max(2000, 'Description is too long (max 2000 characters)'),
  language: z.enum(LANGUAGES).default('en'),
  locality: z.string().trim().min(2, 'Locality / ward is required').max(100),
  landmark: optionalText(150),
  lat: optionalNumber(-90, 90),
  lng: optionalNumber(-180, 180),
};

function withCoordinates(schema) {
  return schema
    .refine((data) => (data.lat === undefined) === (data.lng === undefined), {
      message: 'Both latitude and longitude are required for a location pin',
      path: ['lat'],
    })
    .transform(({ lat, lng, ...rest }) => ({
      ...rest,
      coordinates: lat !== undefined && lng !== undefined ? { lat, lng } : null,
    }));
}

export const analyzeComplaintSchema = withCoordinates(
  z.object({ ...draftFields, hasPhoto: z.boolean().optional().default(false) }),
);

export const createComplaintSchema = withCoordinates(
  z.object({ ...draftFields, inputMode: z.enum(['text', 'voice']).default('text') }),
);

const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
};

export const citizenListSchema = z.object({
  ...pagination,
  status: z.preprocess(emptyToUndefined, z.enum(STATUSES).optional()),
});

export const adminListSchema = z.object({
  ...pagination,
  limit: z.coerce.number().int().min(1).max(100).default(15),
  search: optionalText(100),
  department: z.preprocess(emptyToUndefined, z.enum([...DEPARTMENT_CODES, 'unassigned']).optional()),
  priority: z.preprocess(emptyToUndefined, z.enum(PRIORITIES).optional()),
  status: z.preprocess(emptyToUndefined, z.enum([...STATUSES, 'open']).optional()),
  flag: z.preprocess(emptyToUndefined, z.enum(['escalated', 'duplicates', 'review']).optional()),
  sort: z.enum(['newest', 'oldest', 'priority']).default('newest'),
});

export const statusUpdateSchema = z.object({
  status: z.enum(STATUSES),
  note: optionalText(500),
});

export const assignSchema = z.object({
  department: z.enum(DEPARTMENT_CODES),
  note: optionalText(500),
});

export const mergeSchema = z.object({
  parentId: z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid complaint reference'),
});

export const complaintIdParam = z.object({
  complaintId: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^CS-\d{4}-\d{5}$/, 'Complaint ID looks like CS-2026-00042'),
});

export const objectIdParam = z.object({
  id: z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid id'),
});

export const departmentUpdateSchema = z
  .object({
    active: z.boolean().optional(),
    description: optionalText(400),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Nothing to update' });

export const mapQuerySchema = z.object({
  includeDemo: z.enum(['true', 'false']).default('true'),
  priority: z.preprocess(emptyToUndefined, z.enum(PRIORITIES).optional()),
  department: z.preprocess(emptyToUndefined, z.enum(DEPARTMENT_CODES).optional()),
  status: z.enum(['open', 'all']).default('open'),
});
