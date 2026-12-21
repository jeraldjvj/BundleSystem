import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middlewares/validate.js';
import { aiotRepository } from '../repositories/aiot.repository.js';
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

router.get('/stores', requireRole('Office Manager'), asyncHandler(async (_req, res) => {
  res.json(await aiotRepository.findStoresAiot());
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

router.get('/st2-database', requireRole('Office Manager'), asyncHandler(async (_req, res) => {
  res.json(await aiotRepository.findSt2Database());
}));

export default router;
