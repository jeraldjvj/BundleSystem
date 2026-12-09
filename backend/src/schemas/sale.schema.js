import { z } from 'zod';

export const saleImeiSchema = z.object({
  imei: z.string().regex(/^\d{15}$/, 'El IMEI debe tener exactamente 15 dígitos'),
});

export const createSaleSchema = z.object({
  imei_1: z.string().regex(/^\d{15}$/, 'El IMEI debe tener exactamente 15 dígitos'),
  store_code: z.string().min(1).max(45),
});

export const updateSaleSchema = z.object({
  imei_1: z.string().regex(/^\d{15}$/, 'El IMEI debe tener exactamente 15 dígitos'),
  store_code: z.string().min(1).max(45),
  status: z.enum(['Valido', 'Repetido'], { message: 'El estado debe ser Valido o Repetido' }),
});

export const saleIdSchema = z.object({
  id: z.string().regex(/^\d+$/, 'ID de venta inválido'),
});
