import { z } from 'zod';

export const capaStoreIdSchema = z.object({
  capa_stores_id: z.coerce.number().int().positive(),
});

export const createCapaStoreSchema = z.object({
  user_id: z.coerce.number().int().positive(),
  store_code: z.string().min(1).max(45),
  best_brand: z.string().min(1).max(45),
  status: z.enum(['Activo', 'Inactivo'], { message: 'El estatus debe ser Activo o Inactivo' }),
});

export const updateCapaStoreSchema = createCapaStoreSchema.partial();
