import { pool } from '../config/database.js';

export const aiotRepository = {
  // Metas mensuales con datos del usuario asignado
  async findMonthlyTargets() {
    const [rows] = await pool.query(
      `SELECT mt.monthly_target_id AS monthlyTargetId, mt.user_id AS userId, mt.month, mt.target, mt.area,
        u.mi_id AS miId, CONCAT(up.first_name, ' ', up.last_name) AS userName
      FROM monthly_target mt
      LEFT JOIN user u ON u.user_id = mt.user_id
      LEFT JOIN user_profile up ON up.user_id = mt.user_id
      ORDER BY mt.month, userName`
    );
    return rows;
  },

  // Catalogo de modelos AIOT
  async findAiotModels() {
    const [rows] = await pool.query(
      `SELECT aiot_model_id AS aiotModelId, product_id AS productId, name_model AS nameModel, box_code AS boxCode
      FROM aiot_model
      ORDER BY name_model`
    );
    return rows;
  },

  async createMonthlyTarget({ user_id, month, target, area }) {
    const [result] = await pool.query(
      'INSERT INTO monthly_target (user_id, month, target, area) VALUES (?, ?, ?, ?)',
      [user_id, month, target, area]
    );
    return { monthlyTargetId: result.insertId, user_id, month, target, area };
  },

  async updateMonthlyTarget(monthlyTargetId, { user_id, month, target, area }) {
    const [result] = await pool.query(
      'UPDATE monthly_target SET user_id = ?, month = ?, target = ?, area = ? WHERE monthly_target_id = ?',
      [user_id, month, target, area, monthlyTargetId]
    );
    return result.affectedRows > 0;
  },

  async removeMonthlyTarget(monthlyTargetId) {
    const [result] = await pool.query('DELETE FROM monthly_target WHERE monthly_target_id = ?', [monthlyTargetId]);
    return result.affectedRows > 0;
  },

  async createAiotModel({ product_id, name_model, box_code }) {
    const [result] = await pool.query(
      'INSERT INTO aiot_model (product_id, name_model, box_code) VALUES (?, ?, ?)',
      [product_id, name_model, box_code]
    );
    return { aiotModelId: result.insertId, productId: product_id, nameModel: name_model, boxCode: box_code };
  },

  async updateAiotModel(aiotModelId, { product_id, name_model, box_code }) {
    const [result] = await pool.query(
      'UPDATE aiot_model SET product_id = ?, name_model = ?, box_code = ? WHERE aiot_model_id = ?',
      [product_id, name_model, box_code, aiotModelId]
    );
    return result.affectedRows > 0;
  },

  async removeAiotModel(aiotModelId) {
    const [result] = await pool.query('DELETE FROM aiot_model WHERE aiot_model_id = ?', [aiotModelId]);
    return result.affectedRows > 0;
  },

  // Tiendas AIOT con el usuario responsable
  async findStoresAiot() {
    const [rows] = await pool.query(
      `SELECT sa.stores_aiot_id AS storesAiotId, sa.user_id AS userId, sa.store_name AS storeName, sa.city,
        sa.capacity, sa.category, sa.best_model AS bestModel,
        u.mi_id AS miId, CONCAT(up.first_name, ' ', up.last_name) AS userName
      FROM stores_aiot sa
      LEFT JOIN user u ON u.user_id = sa.user_id
      LEFT JOIN user_profile up ON up.user_id = sa.user_id
      ORDER BY sa.store_name`
    );
    return rows;
  },

  async createStoreAiot({ user_id, store_name, city, capacity, category, best_model }) {
    // stores_aiot_id no es AUTO_INCREMENT en el esquema: se genera con MAX+1
    const [[{ nextId }]] = await pool.query(
      'SELECT COALESCE(MAX(stores_aiot_id), 0) + 1 AS nextId FROM stores_aiot'
    );
    await pool.query(
      'INSERT INTO stores_aiot (stores_aiot_id, user_id, store_name, city, capacity, category, best_model) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [nextId, user_id, store_name, city, capacity ?? null, category || null, best_model || null]
    );
    return { storesAiotId: nextId, user_id, store_name, city, capacity, category, best_model };
  },

  async updateStoreAiot(storesAiotId, { user_id, store_name, city, capacity, category, best_model }) {
    const [result] = await pool.query(
      'UPDATE stores_aiot SET user_id = ?, store_name = ?, city = ?, capacity = ?, category = ?, best_model = ? WHERE stores_aiot_id = ?',
      [user_id, store_name, city, capacity ?? null, category || null, best_model || null, storesAiotId]
    );
    return result.affectedRows > 0;
  },

  async removeStoreAiot(storesAiotId) {
    const [result] = await pool.query('DELETE FROM stores_aiot WHERE stores_aiot_id = ?', [storesAiotId]);
    return result.affectedRows > 0;
  },

  async createSt2Record({ user_id, stores_aiot_id, aiot_model_id, qty, photo_evidence }) {
    const [result] = await pool.query(
      'INSERT INTO st2_database (user_id, stores_aiot_id, aiot_model_id, qty, create_time, photo_evidence) VALUES (?, ?, ?, ?, NOW(), ?)',
      [user_id, stores_aiot_id, aiot_model_id, qty, photo_evidence]
    );
    return { st2DatabaseId: result.insertId };
  },

  // Varias filas de un mismo registro ST2: misma tienda, misma foto, distinto modelo/cantidad
  async createSt2RecordsBulk(userId, storesAiotId, lines, photoEvidence) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const ids = [];
      for (const line of lines) {
        const [result] = await connection.query(
          'INSERT INTO st2_database (user_id, stores_aiot_id, aiot_model_id, qty, create_time, photo_evidence) VALUES (?, ?, ?, ?, NOW(), ?)',
          [userId, storesAiotId, line.aiot_model_id, line.qty, photoEvidence]
        );
        ids.push(result.insertId);
      }
      await connection.commit();
      return { count: ids.length };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  // Tiendas AIOT asignadas a un usuario (su ruta)
  async findStoresAiotByUser(userId) {
    const [rows] = await pool.query(
      `SELECT stores_aiot_id AS storesAiotId, store_name AS storeName, city
      FROM stores_aiot WHERE user_id = ? ORDER BY store_name`,
      [userId]
    );
    return rows;
  },

  // Registros ST2 con usuario, modelo y tienda AIOT
  async findSt2Database() {
    const [rows] = await pool.query(
      `SELECT st2.st2_database_id AS st2DatabaseId, st2.qty, st2.create_time AS createTime, st2.photo_evidence AS photoEvidence,
        st2.stores_aiot_id AS storesAiotId, st2.aiot_model_id AS aiotModelId,
        u.mi_id AS miId, CONCAT(up.first_name, ' ', up.last_name) AS userName,
        am.name_model AS nameModel, am.product_id AS productId,
        sa.store_name AS storeName, sa.city AS storeCity
      FROM st2_database st2
      LEFT JOIN user u ON u.user_id = st2.user_id
      LEFT JOIN user_profile up ON up.user_id = st2.user_id
      LEFT JOIN aiot_model am ON am.aiot_model_id = st2.aiot_model_id
      LEFT JOIN stores_aiot sa ON sa.stores_aiot_id = st2.stores_aiot_id
      ORDER BY st2.create_time DESC`
    );
    return rows;
  },

  async updateSt2Record(id, data) {
    const [result] = await pool.query(
      'UPDATE st2_database SET stores_aiot_id = ?, aiot_model_id = ?, qty = ? WHERE st2_database_id = ?',
      [data.stores_aiot_id, data.aiot_model_id, data.qty, id]
    );
    return result.affectedRows > 0;
  },

  async deleteSt2Record(id) {
    const [result] = await pool.query('DELETE FROM st2_database WHERE st2_database_id = ?', [id]);
    return result.affectedRows > 0;
  },
};
