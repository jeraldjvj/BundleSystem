import { Router } from 'express';
import { capaDatabaseController } from '../controllers/capaDatabase.controller.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/', asyncHandler(capaDatabaseController.getAll));

export default router;
