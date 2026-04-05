import { z } from 'zod';
import { ValidationError } from '../models/errors.js';

// ─── Reusable validate middleware factory ─────────────────────────────────────
export function validate(schema, target = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const details = result.error.errors.map(e => ({
        field:   e.path.join('.'),
        message: e.message,
      }));
      return next(new ValidationError('Invalid input', details));
    }
    req[target] = result.data;   // replace with cleaned, typed data
    next();
  };
}

// ─── Auth schemas ─────────────────────────────────────────────────────────────
export const registerSchema = z.object({
  name:     z.string().trim().min(2).max(80),
  email:    z.string().trim().email(),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email:    z.string().trim().email(),
  password: z.string().min(1),
});

// ─── Record schemas ───────────────────────────────────────────────────────────
export const createRecordSchema = z.object({
  amount:   z.number({ invalid_type_error: 'Amount must be a number' }).positive(),
  type:     z.enum(['income', 'expense']),
  category: z.string().trim().min(1).max(60),
  date:     z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  notes:    z.string().trim().max(500).optional(),
});

export const updateRecordSchema = createRecordSchema.partial();

export const recordQuerySchema = z.object({
  type:     z.enum(['income', 'expense']).optional(),
  category: z.string().trim().optional(),
  from:     z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to:       z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  search:   z.string().trim().max(100).optional(),
  page:     z.coerce.number().int().min(1).default(1),
  limit:    z.coerce.number().int().min(1).max(100).default(20),
  sort:     z.enum(['date:asc','date:desc','amount:asc','amount:desc']).default('date:desc'),
});

// ─── User schemas ─────────────────────────────────────────────────────────────
export const updateRoleSchema   = z.object({ role:   z.enum(['viewer','analyst','admin']) });
export const updateStatusSchema = z.object({ status: z.enum(['active','inactive']) });
