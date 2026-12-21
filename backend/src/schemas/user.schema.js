import { z } from 'zod';

export const userIdSchema = z.object({
  user_id: z.coerce.number().int().positive(),
});

export const createUserSchema = z.object({
  mi_id: z.string().min(1).max(10),
  email: z.string().email().max(255),
  password_hash: z.string().min(1).max(255),
  status: z.enum(['active', 'inactive']).default('active'),
  level_user: z.enum(['Office Manager', 'City Manager', 'Field Force', 'Inspector', 'Eventual']).default('Field Force'),
  assigned_store_codes: z.array(z.string().min(1).max(45)).max(1000).optional(),
  first_name: z.string().min(1).max(50),
  last_name: z.string().min(1).max(60),
  role_title: z.string().min(1).max(45),
  department_area: z.string().max(45).nullish(),
  date_of_birth: z.coerce.date(),
  city: z.string().min(1).max(45),
  head_in_charge: z.string().min(1).max(200),
  profile_picture: z.string().max(255).optional(),
});

export const updateUserSchema = createUserSchema.partial().extend({
  // true cuando la contraseña fue restablecida por un administrador (temporal)
  password_temporary: z.boolean().optional(),
});
