import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middlewares/validate.js';
import { aiotRepository } from '../repositories/aiot.repository.js';
import { pool } from '../config/database.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireRole } from '../middlewares/requireRole.js';
import { HttpError } from '../utils/HttpError.js';
import { uploadPicture } from '../middlewares/uploadPicture.js';
import fs from 'node:fs';
import path from 'node:path';

const router = Router();

// Visualizacion exclusiva de Office Manager
router.get('/monthly-targets', requireRole('Office Manager'), asyncHandler(async (_req, res) => {
  res.json(await aiotRepository.findMonthlyTargets());
}));

const monthlyTargetSchema = z.object({
  user_id: z.coerce.number().int().positive(),
  month: z.coerce.number().int().min(1).max(12),
  target: z.coerce.number().int().min(0),
  area: z.string().min(1).max(45),
});

router.post('/monthly-targets', requireRole('Office Manager'), validate(monthlyTargetSchema), asyncHandler(async (req, res) => {
  res.status(201).json(await aiotRepository.createMonthlyTarget(req.body));
}));

router.patch('/monthly-targets/:id', requireRole('Office Manager'), validate(monthlyTargetSchema), asyncHandler(async (req, res) => {
  const updated = await aiotRepository.updateMonthlyTarget(req.params.id, req.body);
  if (!updated) throw new HttpError(404, 'Meta no encontrada');
  res.json({ message: 'Meta actualizada correctamente' });
}));

router.delete('/monthly-targets/:id', requireRole('Office Manager'), asyncHandler(async (req, res) => {
  const deleted = await aiotRepository.removeMonthlyTarget(req.params.id);
  if (!deleted) throw new HttpError(404, 'Meta no encontrada');
  res.json({ message: 'Meta eliminada correctamente' });
}));

// Areas disponibles segun los valores registrados en user_profile.department_area
router.get('/areas', requireRole('Office Manager'), asyncHandler(async (_req, res) => {
  const [rows] = await pool.query(
    "SELECT DISTINCT department_area FROM user_profile WHERE department_area IS NOT NULL AND department_area != '' ORDER BY department_area"
  );
  res.json(rows.map(r => r.department_area));
}));

router.get('/stores', requireRole('Office Manager'), asyncHandler(async (_req, res) => {
  res.json(await aiotRepository.findStoresAiot());
}));

const storeAiotSchema = z.object({
  user_id: z.coerce.number().int().positive(),
  store_name: z.string().min(1).max(80),
  city: z.string().min(1).max(45),
  capacity: z.coerce.number().int().min(0).nullish(),
  category: z.enum(['S', 'A', 'B', 'C', 'D']).nullish(),
  best_model: z.string().max(60).nullish(),
});

router.post('/stores', requireRole('Office Manager'), validate(storeAiotSchema), asyncHandler(async (req, res) => {
  res.status(201).json(await aiotRepository.createStoreAiot(req.body));
}));

router.patch('/stores/:id', requireRole('Office Manager'), validate(storeAiotSchema), asyncHandler(async (req, res) => {
  const updated = await aiotRepository.updateStoreAiot(req.params.id, req.body);
  if (!updated) throw new HttpError(404, 'Tienda no encontrada');
  res.json({ message: 'Tienda actualizada correctamente' });
}));

router.delete('/stores/:id', requireRole('Office Manager'), asyncHandler(async (req, res) => {
  const deleted = await aiotRepository.removeStoreAiot(req.params.id);
  if (!deleted) throw new HttpError(404, 'Tienda no encontrada');
  res.json({ message: 'Tienda eliminada correctamente' });
}));

router.get('/models', requireRole('Office Manager'), asyncHandler(async (_req, res) => {
  res.json(await aiotRepository.findAiotModels());
}));

const aiotModelSchema = z.object({
  product_id: z.string().min(1).max(45),
  name_model: z.string().min(1).max(80),
  box_code: z.string().min(1).max(45),
});

router.post('/models', requireRole('Office Manager'), validate(aiotModelSchema), asyncHandler(async (req, res) => {
  res.status(201).json(await aiotRepository.createAiotModel(req.body));
}));

router.patch('/models/:id', requireRole('Office Manager'), validate(aiotModelSchema), asyncHandler(async (req, res) => {
  const updated = await aiotRepository.updateAiotModel(req.params.id, req.body);
  if (!updated) throw new HttpError(404, 'Modelo no encontrado');
  res.json({ message: 'Modelo actualizado correctamente' });
}));

router.delete('/models/:id', requireRole('Office Manager'), asyncHandler(async (req, res) => {
  const deleted = await aiotRepository.removeAiotModel(req.params.id);
  if (!deleted) throw new HttpError(404, 'Modelo no encontrado');
  res.json({ message: 'Modelo eliminado correctamente' });
}));

router.get('/st2-database', requireRole('Office Manager'), asyncHandler(async (_req, res) => {
  res.json(await aiotRepository.findSt2Database());
}));

// Datos para el formulario Subir ST2 TV: tiendas AIOT propias + catalogo de modelos (cualquier usuario autenticado)
const st2EditSchema = z.object({
  stores_aiot_id: z.coerce.number().int().positive(),
  aiot_model_id: z.coerce.number().int().positive(),
  qty: z.coerce.number().int().positive(),
});

router.patch('/st2/:id', requireRole('Office Manager'), validate(st2EditSchema), asyncHandler(async (req, res) => {
  const updated = await aiotRepository.updateSt2Record(req.params.id, req.body);
  if (!updated) throw new HttpError(404, 'Registro no encontrado');
  res.json({ message: 'Registro actualizado correctamente' });
}));

router.delete('/st2/:id', requireRole('Office Manager'), asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT photo_evidence FROM st2_database WHERE st2_database_id = ?', [req.params.id]);
  if (rows.length === 0) throw new HttpError(404, 'Registro no encontrado');
  const photoEvidence = rows[0].photo_evidence;

  const deleted = await aiotRepository.deleteSt2Record(req.params.id);
  if (!deleted) throw new HttpError(404, 'Registro no encontrado');

  // Si la foto ya no la usa ningún otro registro, eliminar el archivo del servidor
  if (photoEvidence) {
    const [refs] = await pool.query('SELECT COUNT(*) AS total FROM st2_database WHERE photo_evidence = ?', [photoEvidence]);
    if (refs[0].total === 0) {
      const fileName = path.basename(photoEvidence);
      const filePath = path.join('/app/backend/uploads', fileName);
      fs.unlink(filePath, () => {});
    }
  }

  res.json({ message: 'Registro eliminado correctamente' });
}));

// Reporte de Metas AIOT: Office Manager ve la suma de todo, City Manager su equipo,
// y cada usuario Cross - AIOT sus propios datos
router.get('/meta-report', asyncHandler(async (req, res) => {
  const [meRows] = await pool.query(
    `SELECT u.level_user AS levelUser, up.department_area AS departmentArea,
      CONCAT(up.first_name, ' ', up.last_name) AS fullName
    FROM user u LEFT JOIN user_profile up ON up.user_id = u.user_id
    WHERE u.user_id = ?`,
    [req.user.userId]
  );
  if (meRows.length === 0) throw new HttpError(404, 'Usuario no encontrado');
  const me = meRows[0];
  const isOM = me.levelUser === 'Office Manager';
  const isCM = me.levelUser === 'City Manager';
  const isCrossAiot = (me.departmentArea || '').toLowerCase() === 'cross - aiot';
  if (!isOM && !isCM && !isCrossAiot) throw new HttpError(403, 'No tienes acceso a este reporte');

  let userFilter;
  let scope;
  if (isOM) {
    scope = 'all';
    userFilter = `up.department_area = 'Cross - AIOT' AND u.status = 'active'`;
  } else if (isCM) {
    scope = 'team';
    userFilter = `up.department_area = 'Cross - AIOT' AND u.status = 'active' AND up.head_in_charge = ${pool.escape(me.fullName)}`;
  } else {
    scope = 'self';
    userFilter = `u.user_id = ${pool.escape(req.user.userId)}`;
  }

  const [users] = await pool.query(
    `SELECT u.user_id AS userId, u.mi_id AS miId, CONCAT(up.first_name, ' ', up.last_name) AS userName, up.city
    FROM user u JOIN user_profile up ON up.user_id = u.user_id
    WHERE ${userFilter}
    ORDER BY up.first_name, up.last_name`
  );

  const result = [];
  for (const usr of users) {
    const [[targetRow]] = await pool.query(
      'SELECT COALESCE(SUM(target), 0) AS target FROM monthly_target WHERE user_id = ? AND month = MONTH(NOW())',
      [usr.userId]
    );
    const [[totalRow]] = await pool.query(
      `SELECT COALESCE(SUM(qty), 0) AS totalQty FROM st2_database
      WHERE user_id = ? AND MONTH(create_time) = MONTH(NOW()) AND YEAR(create_time) = YEAR(NOW())`,
      [usr.userId]
    );
    const [byModel] = await pool.query(
      `SELECT am.name_model AS nameModel, SUM(st2.qty) AS qty
      FROM st2_database st2 JOIN aiot_model am ON am.aiot_model_id = st2.aiot_model_id
      WHERE st2.user_id = ? AND MONTH(st2.create_time) = MONTH(NOW()) AND YEAR(st2.create_time) = YEAR(NOW())
      GROUP BY am.aiot_model_id, am.name_model ORDER BY qty DESC`,
      [usr.userId]
    );
    const [byDate] = await pool.query(
      `SELECT DATE_FORMAT(create_time, '%Y-%m-%d') AS date, SUM(qty) AS qty
      FROM st2_database
      WHERE user_id = ? AND MONTH(create_time) = MONTH(NOW()) AND YEAR(create_time) = YEAR(NOW())
      GROUP BY DATE_FORMAT(create_time, '%Y-%m-%d') ORDER BY date`,
      [usr.userId]
    );
    result.push({
      userId: usr.userId,
      userName: usr.userName,
      miId: usr.miId,
      city: usr.city,
      target: Number(targetRow.target) || 0,
      totalQty: Number(totalRow.totalQty) || 0,
      byModel: byModel.map(r => ({ nameModel: r.nameModel, qty: Number(r.qty) })),
      byDate: byDate.map(r => ({ date: r.date, qty: Number(r.qty) })),
    });
  }

  res.json({ scope, month: new Date().getMonth() + 1, users: result });
}));

router.get('/st2-form-data', asyncHandler(async (req, res) => {
  const [stores, models] = await Promise.all([
    aiotRepository.findStoresAiotByUser(req.user.userId),
    aiotRepository.findAiotModels(),
  ]);
  res.json({ stores, models });
}));

// Registro ST2 con evidencia fotografica; el user_id sale de la sesion
router.post('/st2', uploadPicture.single('photo'), asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, 'La evidencia fotográfica es obligatoria');
  const storesAiotId = Number(req.body.stores_aiot_id);
  const aiotModelId = Number(req.body.aiot_model_id);
  const qty = Number(req.body.qty);
  if (!Number.isInteger(storesAiotId) || storesAiotId <= 0) throw new HttpError(400, 'Selecciona una tienda válida');
  if (!req.body.lines) {
    if (!Number.isInteger(aiotModelId) || aiotModelId <= 0) throw new HttpError(400, 'Selecciona un modelo válido');
    if (!Number.isInteger(qty) || qty <= 0) throw new HttpError(400, 'La cantidad debe ser un entero mayor a 0');
  }

  // La tienda debe pertenecer a la ruta del propio usuario
  const myStores = await aiotRepository.findStoresAiotByUser(req.user.userId);
  if (!myStores.some(st => Number(st.storesAiotId) === storesAiotId)) {
    throw new HttpError(403, 'Esa tienda no está asignada a tu ruta');
  }

  // Modo multiple: 'lines' es un JSON con [{ aiot_model_id, qty }, ...] que comparten tienda y foto
  if (req.body.lines) {
    let lines;
    try {
      lines = JSON.parse(req.body.lines);
    } catch {
      throw new HttpError(400, 'El formato de los modelos es inválido');
    }
    if (!Array.isArray(lines) || lines.length === 0 || lines.length > 20) {
      throw new HttpError(400, 'Debes incluir entre 1 y 20 modelos');
    }
    for (const line of lines) {
      const mid = Number(line.aiot_model_id);
      const q = Number(line.qty);
      if (!Number.isInteger(mid) || mid <= 0) throw new HttpError(400, 'Todos los modelos deben ser válidos');
      if (!Number.isInteger(q) || q <= 0) throw new HttpError(400, 'Todas las cantidades deben ser enteros mayores a 0');
    }
    const result = await aiotRepository.createSt2RecordsBulk(
      req.user.userId, storesAiotId,
      lines.map(l => ({ aiot_model_id: Number(l.aiot_model_id), qty: Number(l.qty) })),
      `uploads/${req.file.filename}`
    );
    return res.status(201).json({ ...result, message: `${result.count} registro(s) ST2 guardados correctamente` });
  }

  const created = await aiotRepository.createSt2Record({
    user_id: req.user.userId,
    stores_aiot_id: storesAiotId,
    aiot_model_id: aiotModelId,
    qty,
    photo_evidence: `uploads/${req.file.filename}`,
  });
  res.status(201).json({ ...created, message: 'Registro ST2 guardado correctamente' });
}));

export default router;
