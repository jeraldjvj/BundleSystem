import { Router } from 'express';
import { aiotRepository } from '../repositories/aiot.repository.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireRole } from '../middlewares/requireRole.js';

const router = Router();

// Visualizacion exclusiva de Office Manager
router.get('/monthly-targets', requireRole('Office Manager'), asyncHandler(async (_req, res) => {
  res.json(await aiotRepository.findMonthlyTargets());
}));

router.get('/stores', requireRole('Office Manager'), asyncHandler(async (_req, res) => {
  res.json(await aiotRepository.findStoresAiot());
}));

router.get('/models', requireRole('Office Manager'), asyncHandler(async (_req, res) => {
  res.json(await aiotRepository.findAiotModels());
}));

router.get('/st2-database', requireRole('Office Manager'), asyncHandler(async (_req, res) => {
  res.json(await aiotRepository.findSt2Database());
}));

export default router;
