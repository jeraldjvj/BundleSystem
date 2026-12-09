import { Router } from 'express';
import { saleController } from '../controllers/sale.controller.js';
import { validate } from '../middlewares/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireRole } from '../middlewares/requireRole.js';
import { saleImeiSchema, createSaleSchema } from '../schemas/sale.schema.js';

const router = Router();

router.get('/mine', requireRole('Eventual'), asyncHandler(saleController.listMine));
router.get('/check-imei/:imei', requireRole('Eventual'), validate(saleImeiSchema, 'params'), asyncHandler(saleController.checkImei));
router.post('/', requireRole('Eventual'), validate(createSaleSchema), asyncHandler(saleController.create));

export default router;
