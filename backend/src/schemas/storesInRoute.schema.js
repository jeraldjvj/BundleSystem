import { z } from 'zod';

export const storesInRouteIdSchema = z.object({
  stores_in_route_id: z.coerce.number().int().positive(),
});

export const updateStoresInRouteSchema = z.object({
  user_id: z.coerce.number().int().positive(),
});

export const bulkUpsertStoresInRouteSchema = z.object({
  entries: z.array(z.object({
    store_code: z.string().min(1).max(45),
    user_id: z.coerce.number().int().positive(),
  })).min(1).max(1000),
});
