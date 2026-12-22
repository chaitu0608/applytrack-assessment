import { z } from 'zod';
import { STATUSES } from '../models/Application.js';

// '' (from an empty HTML date input) and null both mean "no date". They are handled
// before coercion because new Date(null) would silently become 1 Jan 1970.
const optionalDate = z.union([
  z.null(),
  z.literal('').transform(() => null),
  z.string().pipe(z.coerce.date()),
]);

const optionalUrl = z
  .string()
  .trim()
  .refine((v) => v === '' || /^https?:\/\/\S+$/i.test(v), 'Job URL must start with http:// or https://');

const base = {
  company: z.string().trim().min(1, 'Company is required').max(100),
  role: z.string().trim().min(1, 'Role is required').max(100),
  status: z.enum(STATUSES),
  location: z.string().trim().max(100),
  jobUrl: optionalUrl,
  salary: z.string().trim().max(50),
  appliedDate: optionalDate,
  followUpDate: optionalDate,
  notes: z.string().trim().max(2000),
};

export const createApplicationSchema = z
  .object(base)
  .partial()
  .required({ company: true, role: true })
  .strict();

export const updateApplicationSchema = z
  .object(base)
  .partial()
  .strict()
  .refine((obj) => Object.keys(obj).length > 0, 'Provide at least one field to update');

export const listQuerySchema = z.object({
  status: z.enum(STATUSES).optional(),
  search: z.string().trim().max(100).optional(),
  sort: z.enum(['newest', 'oldest', 'company', 'updated']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
