import { Router } from 'express';
import { saleController } from '../controllers/sale.controller.js';
import { validate } from '../middlewares/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireRole } from '../middlewares/requireRole.js';
import { saleImeiSchema, createSaleSchema, updateSaleSchema, saleIdSchema } from '../schemas/sale.schema.js';

const router = Router();

router.get('/', requireRole('Office Manager'), asyncHandler(saleController.listAll));
router.post('/update-distributors', requireRole('Office Manager'), asyncHandler(saleController.updateDistributors));
router.put('/:id', requireRole('Office Manager'), validate(saleIdSchema, 'params'), validate(updateSaleSchema), asyncHandler(saleController.update));
router.delete('/:id', requireRole('Office Manager'), validate(saleIdSchema, 'params'), asyncHandler(saleController.remove));
router.get('/mine', requireRole('Eventual'), asyncHandler(saleController.listMine));
router.get('/check-imei/:imei', requireRole('Eventual'), validate(saleImeiSchema, 'params'), asyncHandler(saleController.checkImei));
router.post('/', requireRole('Eventual'), validate(createSaleSchema), asyncHandler(saleController.create));

export default router;
