import { Router } from 'express';
import { capaDatabaseController } from '../controllers/capaDatabase.controller.js';
import { validate } from '../middlewares/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { weeklyQuerySchema, saveWeeklySchema } from '../schemas/capaDatabase.schema.js';

const router = Router();

router.get('/', asyncHandler(capaDatabaseController.getAll));
router.get('/weekly', validate(weeklyQuerySchema, 'query'), asyncHandler(capaDatabaseController.getWeeklyEntries));
router.get('/weekly-summary', asyncHandler(capaDatabaseController.getWeeklySummary));
router.post('/weekly', validate(saveWeeklySchema), asyncHandler(capaDatabaseController.saveWeekly));

export default router;
