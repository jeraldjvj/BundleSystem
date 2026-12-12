import { Router } from 'express';
import { capaStoreController } from '../controllers/capaStore.controller.js';
import { validate } from '../middlewares/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireRole } from '../middlewares/requireRole.js';
import { capaStoreIdSchema, createCapaStoreSchema, updateCapaStoreSchema } from '../schemas/capaStore.schema.js';

const router = Router();

router.get('/', asyncHandler(capaStoreController.getAll));
router.get('/mine', asyncHandler(capaStoreController.getMine));
router.post('/', requireRole('Office Manager'), validate(createCapaStoreSchema), asyncHandler(capaStoreController.create));
router.patch('/:capa_stores_id', requireRole('Office Manager'), validate(capaStoreIdSchema, 'params'), validate(updateCapaStoreSchema), asyncHandler(capaStoreController.update));
router.delete('/:capa_stores_id', requireRole('Office Manager'), validate(capaStoreIdSchema, 'params'), asyncHandler(capaStoreController.remove));

export default router;
