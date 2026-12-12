import { z } from 'zod';

export const brandModelIdSchema = z.object({
  brand_model_id: z.coerce.number().int().positive(),
});

export const createBrandModelSchema = z.object({
  brand_model_name: z.string().min(1).max(45),
  brand_id: z.coerce.number().int().positive(),
  level: z.string().min(1).max(45),
  status: z.string().min(1).max(45).default('Activo'),
});

export const updateBrandModelSchema = createBrandModelSchema.partial();
