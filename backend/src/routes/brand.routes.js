import { Router } from 'express';
import { brandController } from '../controllers/brand.controller.js';
import { validate } from '../middlewares/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireRole } from '../middlewares/requireRole.js';
import { brandIdSchema, createBrandSchema, updateBrandSchema } from '../schemas/brand.schema.js';

const router = Router();

router.get('/', asyncHandler(brandController.getAll));
router.post('/', requireRole('Office Manager'), validate(createBrandSchema), asyncHandler(brandController.create));
router.patch('/:brand_id', requireRole('Office Manager'), validate(brandIdSchema, 'params'), validate(updateBrandSchema), asyncHandler(brandController.update));
router.delete('/:brand_id', requireRole('Office Manager'), validate(brandIdSchema, 'params'), asyncHandler(brandController.remove));

export default router;
