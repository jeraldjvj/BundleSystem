import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middlewares/validate.js';
import { aiotRepository } from '../repositories/aiot.repository.js';
import { pool } from '../config/database.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireRole } from '../middlewares/requireRole.js';

const router = Router();

// Visualizacion exclusiva de Office Manager
router.get('/monthly-targets', requireRole('Office Manager'), asyncHandler(async (_req, res) => {
  res.json(await aiotRepository.findMonthlyTargets());
}));

const monthlyTargetSchema = z.object({
  user_id: z.coerce.number().int().positive(),
  month: z.coerce.number().int().min(1).max(12),
  target: z.coerce.number().int().min(0),
  area: z.string().min(1).max(45),
});

router.post('/monthly-targets', requireRole('Office Manager'), validate(monthlyTargetSchema), asyncHandler(async (req, res) => {
  res.status(201).json(await aiotRepository.createMonthlyTarget(req.body));
}));

router.patch('/monthly-targets/:id', requireRole('Office Manager'), validate(monthlyTargetSchema), asyncHandler(async (req, res) => {
  const updated = await aiotRepository.updateMonthlyTarget(req.params.id, req.body);
  if (!updated) throw new HttpError(404, 'Meta no encontrada');
  res.json({ message: 'Meta actualizada correctamente' });
}));

router.delete('/monthly-targets/:id', requireRole('Office Manager'), asyncHandler(async (req, res) => {
  const deleted = await aiotRepository.removeMonthlyTarget(req.params.id);
  if (!deleted) throw new HttpError(404, 'Meta no encontrada');
  res.json({ message: 'Meta eliminada correctamente' });
}));

// Areas disponibles segun los valores registrados en user_profile.department_area
router.get('/areas', requireRole('Office Manager'), asyncHandler(async (_req, res) => {
  const [rows] = await pool.query(
    "SELECT DISTINCT department_area FROM user_profile WHERE department_area IS NOT NULL AND department_area != '' ORDER BY department_area"
  );
  res.json(rows.map(r => r.department_area));
}));

router.get('/stores', requireRole('Office Manager'), asyncHandler(async (_req, res) => {
  res.json(await aiotRepository.findStoresAiot());
}));

const storeAiotSchema = z.object({
  user_id: z.coerce.number().int().positive(),
  store_name: z.string().min(1).max(80),
  city: z.string().min(1).max(45),
  capacity: z.coerce.number().int().min(0).nullish(),
  category: z.enum(['S', 'A', 'B', 'C', 'D']).nullish(),
  best_model: z.string().max(60).nullish(),
});

router.post('/stores', requireRole('Office Manager'), validate(storeAiotSchema), asyncHandler(async (req, res) => {
  res.status(201).json(await aiotRepository.createStoreAiot(req.body));
}));

router.patch('/stores/:id', requireRole('Office Manager'), validate(storeAiotSchema), asyncHandler(async (req, res) => {
  const updated = await aiotRepository.updateStoreAiot(req.params.id, req.body);
  if (!updated) throw new HttpError(404, 'Tienda no encontrada');
  res.json({ message: 'Tienda actualizada correctamente' });
}));

router.delete('/stores/:id', requireRole('Office Manager'), asyncHandler(async (req, res) => {
  const deleted = await aiotRepository.removeStoreAiot(req.params.id);
  if (!deleted) throw new HttpError(404, 'Tienda no encontrada');
  res.json({ message: 'Tienda eliminada correctamente' });
}));

router.get('/models', requireRole('Office Manager'), asyncHandler(async (_req, res) => {
  res.json(await aiotRepository.findAiotModels());
}));

const aiotModelSchema = z.object({
  product_id: z.string().min(1).max(45),
  name_model: z.string().min(1).max(80),
  box_code: z.string().min(1).max(45),
});

router.post('/models', requireRole('Office Manager'), validate(aiotModelSchema), asyncHandler(async (req, res) => {
  res.status(201).json(await aiotRepository.createAiotModel(req.body));
}));

router.patch('/models/:id', requireRole('Office Manager'), validate(aiotModelSchema), asyncHandler(async (req, res) => {
  const updated = await aiotRepository.updateAiotModel(req.params.id, req.body);
  if (!updated) throw new HttpError(404, 'Modelo no encontrado');
  res.json({ message: 'Modelo actualizado correctamente' });
}));

router.delete('/models/:id', requireRole('Office Manager'), asyncHandler(async (req, res) => {
  const deleted = await aiotRepository.removeAiotModel(req.params.id);
  if (!deleted) throw new HttpError(404, 'Modelo no encontrado');
  res.json({ message: 'Modelo eliminado correctamente' });
}));

router.get('/st2-database', requireRole('Office Manager'), asyncHandler(async (_req, res) => {
  res.json(await aiotRepository.findSt2Database());
}));

export default router;
