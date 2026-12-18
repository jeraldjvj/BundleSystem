import { z } from 'zod';

export const storeCodeSchema = z.object({
  store_code: z.string().min(1).max(45),
});

export const createStoreSchema = z.object({
  store_code: z.string().min(1).max(45),
  user_id: z.coerce.number().int().positive(),

  store_name: z.string().min(1).max(70),
  city: z.string().min(1).max(50),
  capacity: z.coerce.number().int().min(0),
  category: z.enum(['S', 'A', 'B', 'C', 'D']),
});

export const updateStoreSchema = createStoreSchema.partial();

export const bulkCreateStoreSchema = z.object({
  stores: z.array(createStoreSchema).min(1).max(1000),
});
