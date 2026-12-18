import { z } from 'zod';

// IMEI de celulares (15 dígitos) o serial de tablets (15 caracteres con letras y "/")
const imeiField = z.string()
  .regex(/^[0-9A-Za-z/]{15}$/, 'El IMEI o serial debe tener exactamente 15 caracteres (dígitos, letras o "/")')
  .transform((v) => v.toUpperCase());

export const saleImeiSchema = z.object({
  imei: imeiField,
});

export const createSaleSchema = z.object({
  imei_1: imeiField,
  store_code: z.string().min(1).max(45),
});

export const updateSaleSchema = z.object({
  imei_1: imeiField,
  store_code: z.string().min(1).max(45),
  status: z.enum(['Valido', 'Repetido', 'Subido a XR'], { message: 'El estado debe ser Valido, Repetido o Subido a XR' }),
});

export const saleIdSchema = z.object({
  id: z.string().regex(/^\d+$/, 'ID de venta inválido'),
});
