import { Router } from 'express';
import { capaDatabaseController } from '../controllers/capaDatabase.controller.js';
import { validate } from '../middlewares/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { weeklyQuerySchema, saveWeeklySchema, capaDatabaseIdSchema, updateCapaDatabaseSchema, importCapaDatabaseSchema } from '../schemas/capaDatabase.schema.js';
import { requireRole } from '../middlewares/requireRole.js';

const router = Router();

router.get('/', asyncHandler(capaDatabaseController.getAll));
router.get('/report', requireRole('Office Manager', 'City Manager', 'Inspector'), asyncHandler(capaDatabaseController.getCapaReport));
router.get('/weeks', requireRole('Office Manager', 'City Manager', 'Inspector'), asyncHandler(capaDatabaseController.getAvailableWeeks));
router.get('/weekly', validate(weeklyQuerySchema, 'query'), asyncHandler(capaDatabaseController.getWeeklyEntries));
router.get('/weekly-summary', asyncHandler(capaDatabaseController.getWeeklySummary));
router.post('/weekly', validate(saveWeeklySchema), asyncHandler(capaDatabaseController.saveWeekly));
router.post('/import', requireRole('Office Manager'), validate(importCapaDatabaseSchema), asyncHandler(capaDatabaseController.importRows));
router.patch('/:capa_database_id', requireRole('Office Manager'), validate(capaDatabaseIdSchema, 'params'), validate(updateCapaDatabaseSchema), asyncHandler(capaDatabaseController.update));
router.delete('/:capa_database_id', requireRole('Office Manager'), validate(capaDatabaseIdSchema, 'params'), asyncHandler(capaDatabaseController.remove));

export default router;
