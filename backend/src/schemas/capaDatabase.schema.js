import { z } from 'zod';

export const weeklyQuerySchema = z.object({
  capa_stores_id: z.coerce.number().int().positive(),
  week: z.coerce.number().int().min(1).max(53),
});

export const saveWeeklySchema = z.object({
  capa_stores_id: z.coerce.number().int().positive(),
  week: z.coerce.number().int().min(1).max(53),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener formato YYYY-MM-DD'),
  entries: z.array(z.object({
    brand_model_id: z.coerce.number().int().positive(),
    qty_sales: z.coerce.number().int().nonnegative(),
  })).max(500),
});

export const capaDatabaseIdSchema = z.object({
  capa_database_id: z.coerce.number().int().positive(),
});

export const updateCapaDatabaseSchema = z.object({
  qty_sales: z.coerce.number().int().nonnegative().optional(),
  week: z.coerce.number().int().min(1).max(53).optional(),
});

export const importCapaDatabaseSchema = z.object({
  rows: z.array(z.object({
    store_code: z.string().trim().min(1),
    brand_name: z.string().trim().min(1),
    model_name: z.string().trim().min(1),
    qty_sales: z.coerce.number().int().nonnegative(),
    week: z.coerce.number().int().min(1).max(53),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener formato YYYY-MM-DD'),
  })).min(1).max(5000),
});
