import { z } from 'zod';

export const brandIdSchema = z.object({
  brand_id: z.coerce.number().int().positive(),
});

export const createBrandSchema = z.object({
  brand_name: z.string().min(1).max(45),
  logo: z.string().max(255).default(''),
});

export const updateBrandSchema = createBrandSchema.partial();
