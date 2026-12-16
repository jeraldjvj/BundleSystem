import { z } from 'zod';

export const bundleIdSchema = z.object({
  bundle_id: z.coerce.number().int().positive(),
});

export const createBundleSchema = z.object({
  project_id: z.coerce.number().int().positive(),
  user_id: z.coerce.number().int().positive(),
  serial_number: z.string().min(1).max(50),
  bundle_model_id: z.coerce.number().int().positive(),
});

export const updateBundleSchema = createBundleSchema.partial();

export const assignBundleSchema = z.object({
  new_user_id: z.coerce.number().int().positive(),
});

export const bulkCreateBundleSchema = z.object({
  bundles: z.array(createBundleSchema).min(1).max(10000),
});

export const bulkAssignBundleSchema = z.object({
  assignments: z.array(z.object({
    serial_number: z.string().min(1).max(100),
    mi_id: z.string().min(1).max(45),
  })).min(1).max(10000),
});

export const bulkTransferSchema = z.object({
  transfers: z.array(z.object({
    serial_number: z.string().trim().min(1),
    mi_id: z.string().trim().min(1),
  })).min(1).max(500),
});
