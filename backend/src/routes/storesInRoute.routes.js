import { Router } from 'express';
import { storesInRouteController } from '../controllers/storesInRoute.controller.js';
import { validate } from '../middlewares/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireRole } from '../middlewares/requireRole.js';
import { HttpError } from '../utils/HttpError.js';
import {
  storesInRouteIdSchema,
  updateStoresInRouteSchema,
  bulkUpsertStoresInRouteSchema,
} from '../schemas/storesInRoute.schema.js';

const router = Router();

// Solo Office Manager real: ni siquiera Inspector (que el resto del sistema trata como
// Office Manager de solo lectura) puede ver ni modificar estas rutas.
const requireRealOfficeManager = (req, _res, next) => {
  const level = req.user?.originalLevelUser ?? req.user?.levelUser;
  if (level !== 'Office Manager') {
    return next(new HttpError(403, 'Solo usuarios con nivel Office Manager pueden acceder a esta página.'));
  }
  next();
};

// Consulta de la ruta propia: cualquier usuario autenticado ve solo SUS tiendas en ruta
router.get('/mine', asyncHandler(storesInRouteController.getMine));

router.use(requireRealOfficeManager);

router.get('/', requireRole('Office Manager'), asyncHandler(storesInRouteController.getAll));
router.post('/bulk-upsert', requireRole('Office Manager'), validate(bulkUpsertStoresInRouteSchema), asyncHandler(storesInRouteController.bulkUpsert));
router.patch('/:stores_in_route_id', requireRole('Office Manager'), validate(storesInRouteIdSchema, 'params'), validate(updateStoresInRouteSchema), asyncHandler(storesInRouteController.update));
router.delete('/:stores_in_route_id', requireRole('Office Manager'), validate(storesInRouteIdSchema, 'params'), asyncHandler(storesInRouteController.remove));

export default router;
