import { Router } from 'express';
import { reportRepository } from '../repositories/report.repository.js';
import { pool } from '../config/database.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/summary', asyncHandler(async (req, res) => {
  // El scope sale del JWT verificado — el cliente no puede pedir datos de otro usuario
  const userId = req.user.userId;
  const levelUser = req.user.levelUser;
  const level = String(levelUser || '').toLowerCase();
  let scope = null; // null = sin filtro (Office Manager / admin)

  if (level === 'city manager') {
    // El propio usuario + los que lo tienen como head_in_charge
    const [subs] = await pool.query(
      `SELECT up.user_id FROM user_profile up
       WHERE up.head_in_charge = (
         SELECT CONCAT(up2.first_name, ' ', up2.last_name)
         FROM user_profile up2 WHERE up2.user_id = ?
       )`,
      [userId]
    );
    scope = { userIds: [Number(userId), ...subs.map(r => r.user_id)], managerId: Number(userId) };
  } else if (level !== 'office manager' && level !== 'admin') {
    // Field Force u otro: solo lo propio
    scope = { userIds: [Number(userId)] };
  }

  const projectId = Number(req.query.projectId) || null;
  const projectStatus = ['active', 'completed'].includes(req.query.projectStatus) ? req.query.projectStatus : null;
  res.json(await reportRepository.summary(scope, projectId, projectStatus));
}));

router.get('/inventory-status', asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const level = String(req.user.levelUser || '').toLowerCase();

  // City Manager / Field Force solo ven su propio equipo; Office Manager/admin ven todo
  let scopeIds = null;
  if (level === 'city manager') {
    const [subs] = await pool.query(
      `SELECT up.user_id FROM user_profile up
       WHERE up.head_in_charge = (
         SELECT CONCAT(up2.first_name, ' ', up2.last_name)
         FROM user_profile up2 WHERE up2.user_id = ?
       )`,
      [userId]
    );
    scopeIds = [Number(userId), ...subs.map(r => r.user_id)];
  } else if (level !== 'office manager' && level !== 'admin') {
    scopeIds = [Number(userId)];
  }

  const params = [];
  let scopeClause = '';
  if (scopeIds) {
    scopeClause = ' AND u.user_id IN (?)';
    params.push(scopeIds);
  }

  const [rows] = await pool.query(
    `SELECT u.user_id, u.level_user, u.status,
            up.first_name, up.last_name, up.city, up.profile_picture, up.head_in_charge,
            (SELECT COUNT(*) FROM bundle b WHERE b.user_id = u.user_id AND b.status = 'available') AS assigned,
            (SELECT COUNT(*) FROM bundle_delivered bd WHERE bd.user_id = u.user_id) AS delivered
     FROM user u
     JOIN user_profile up ON u.user_id = up.user_id
     WHERE u.level_user IN ('City Manager', 'Field Force')
       AND (
         u.status = 'active'
         OR EXISTS (
           SELECT 1 FROM bundle_delivered bd
           JOIN bundle b ON bd.bundle_id = b.bundle_id
           JOIN project p ON b.project_id = p.project_id
           WHERE bd.user_id = u.user_id AND p.status = 'active'
         )
       )${scopeClause}
     ORDER BY up.city, up.first_name, up.last_name`,
    params
  );

  // Modelos de bandeo presentes en proyectos activos (columnas de la vista por modelo)
  const [modelRows] = await pool.query(
    `SELECT DISTINCT bm.bundle_model_id, bm.bundle_name
     FROM bundle b
     JOIN project p ON b.project_id = p.project_id
     JOIN bundle_model bm ON b.bundle_model_id = bm.bundle_model_id
     WHERE p.status = 'active'
     ORDER BY bm.bundle_name`
  );

  // Conteo por usuario y modelo: inventario (available) y entregados, solo proyectos activos
  const [invByModel] = await pool.query(
    `SELECT b.user_id, b.bundle_model_id, COUNT(*) AS qty
     FROM bundle b
     JOIN project p ON b.project_id = p.project_id
     WHERE b.status = 'available' AND p.status = 'active'
     GROUP BY b.user_id, b.bundle_model_id`
  );
  const [delByModel] = await pool.query(
    `SELECT bd.user_id, b.bundle_model_id, COUNT(*) AS qty
     FROM bundle_delivered bd
     JOIN bundle b ON bd.bundle_id = b.bundle_id
     JOIN project p ON b.project_id = p.project_id
     WHERE p.status = 'active'
     GROUP BY bd.user_id, b.bundle_model_id`
  );
  const toNestedMap = (rows2) => {
    const map = {};
    rows2.forEach((r) => {
      if (!map[r.user_id]) map[r.user_id] = {};
      map[r.user_id][r.bundle_model_id] = Number(r.qty);
    });
    return map;
  };
  const invMap = toNestedMap(invByModel);
  const delMap = toNestedMap(delByModel);

  // Agrupar por ciudad: primero los City Managers, luego su equipo de Field Force
  const cities = {};
  for (const r of rows) {
    const city = r.city || 'Sin ciudad';
    if (!cities[city]) cities[city] = [];
    cities[city].push({
      userId: r.user_id,
      levelUser: r.level_user,
      userStatus: r.status,
      firstName: r.first_name,
      lastName: r.last_name,
      profilePicture: r.profile_picture,
      headInCharge: r.head_in_charge,
      assigned: Number(r.assigned),
      delivered: Number(r.delivered),
      total: Number(r.assigned) + Number(r.delivered),
      inventoryByModel: invMap[r.user_id] || {},
      deliveredByModel: delMap[r.user_id] || {},
    });
  }

  const result = Object.entries(cities).map(([city, members]) => {
    const managers = members.filter(m => m.levelUser === 'City Manager');
    const fieldForce = members.filter(m => m.levelUser !== 'City Manager');
    // FF ordenados por encargado para que el equipo de cada manager quede junto
    fieldForce.sort((a, b) => (a.headInCharge || '').localeCompare(b.headInCharge || '') || a.firstName.localeCompare(b.firstName));
    return { city, members: [...managers, ...fieldForce] };
  }).sort((a, b) => a.city.localeCompare(b.city));

  res.json({
    models: modelRows.map((m) => ({ id: m.bundle_model_id, name: m.bundle_name })),
    cities: result,
  });
}));

router.get('/eventual-status', asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const level = String(req.user.levelUser || '').toLowerCase();

  // City Manager solo ve los Eventuales que lo tienen como encargado;
  // Office Manager/admin ven todo; otros niveles solo lo propio
  let scopeIds = null;
  if (level === 'city manager') {
    const [subs] = await pool.query(
      `SELECT up.user_id FROM user_profile up
       WHERE up.head_in_charge = (
         SELECT CONCAT(up2.first_name, ' ', up2.last_name)
         FROM user_profile up2 WHERE up2.user_id = ?
       )`,
      [userId]
    );
    scopeIds = subs.map(r => r.user_id);
    if (scopeIds.length === 0) scopeIds = [-1];
  } else if (level !== 'office manager' && level !== 'admin') {
    scopeIds = [Number(userId)];
  }

  const params = [];
  let scopeClause = '';
  if (scopeIds) {
    scopeClause = ' AND u.user_id IN (?)';
    params.push(scopeIds);
  }

  const [rows] = await pool.query(
    `SELECT u.user_id, u.level_user,
            up.first_name, up.last_name, up.city, up.profile_picture, up.head_in_charge,
            (SELECT COUNT(*) FROM sales sa WHERE sa.user_id = u.user_id AND UPPER(TRIM(sa.distributor_name)) IN ('MAURICIO LTDA.', 'WANYU')) AS warranty,
            (SELECT COUNT(*) FROM sales sa WHERE sa.user_id = u.user_id AND UPPER(TRIM(sa.distributor_name)) NOT IN ('MAURICIO LTDA.', 'WANYU')) AS no_warranty,
            (SELECT COUNT(*) FROM sales sa WHERE sa.user_id = u.user_id AND sa.status = 'Repetido') AS repeated
     FROM user u
     JOIN user_profile up ON u.user_id = up.user_id
     WHERE u.level_user = 'Eventual' AND u.status = 'active'${scopeClause}
     ORDER BY up.city, up.first_name, up.last_name`,
    params
  );

  const [saleRows] = await pool.query(
    `SELECT sa.user_id AS userId, sa.distributor_name AS distributorName, sa.status, sa.creation_time AS creationTime
     FROM sales sa
     JOIN user u ON sa.user_id = u.user_id
     WHERE u.level_user = 'Eventual'${scopeClause.replace('u.user_id IN (?)', 'sa.user_id IN (?)')}`,
    scopeIds ? [scopeIds] : []
  );
  const salesByUser = {};
  for (const sa of saleRows) {
    if (!salesByUser[sa.userId]) salesByUser[sa.userId] = [];
    salesByUser[sa.userId].push({ distributorName: sa.distributorName, status: sa.status, creationTime: sa.creationTime });
  }

  // Agrupar por ciudad
  const cities = {};
  for (const r of rows) {
    const city = r.city || 'Sin ciudad';
    if (!cities[city]) cities[city] = [];
    cities[city].push({
      userId: r.user_id,
      levelUser: r.level_user,
      firstName: r.first_name,
      lastName: r.last_name,
      profilePicture: r.profile_picture,
      headInCharge: r.head_in_charge,
      warranty: Number(r.warranty),
      noWarranty: Number(r.no_warranty),
      repeated: Number(r.repeated),
      total: Number(r.warranty) + Number(r.no_warranty),
      sales: salesByUser[r.user_id] || [],
    });
  }

  const result = Object.entries(cities)
    .map(([city, members]) => ({ city, members }))
    .sort((a, b) => a.city.localeCompare(b.city));

  res.json(result);
}));

export default router;
