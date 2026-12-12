import { Router } from 'express';
import { brandModelController } from '../controllers/brandModel.controller.js';
import { validate } from '../middlewares/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireRole } from '../middlewares/requireRole.js';
import { brandModelIdSchema, createBrandModelSchema, updateBrandModelSchema } from '../schemas/brandModel.schema.js';

const router = Router();

router.get('/', asyncHandler(brandModelController.getAll));
router.post('/', requireRole('Office Manager'), validate(createBrandModelSchema), asyncHandler(brandModelController.create));
router.patch('/:brand_model_id', requireRole('Office Manager'), validate(brandModelIdSchema, 'params'), validate(updateBrandModelSchema), asyncHandler(brandModelController.update));
router.delete('/:brand_model_id', requireRole('Office Manager'), validate(brandModelIdSchema, 'params'), asyncHandler(brandModelController.remove));

export default router;
