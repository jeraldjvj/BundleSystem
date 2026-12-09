import { pool } from '../config/database.js';

const toDevice = (row) => ({
  productId: row.product_id,
  modelName: row.model_name,
  skuName: row.sku_name,
  distributorName: row.distributor_name || null,
});

export const saleRepository = {
  // Valores únicos de tag_model (primeros 8 dígitos del IMEI) registrados
  async findTagModels() {
    const [rows] = await pool.query('SELECT DISTINCT tag_model FROM smartphones_database');
    return new Set(rows.map(r => String(r.tag_model)));
  },

  async findModelByTagModel(tagModel) {
    const [rows] = await pool.query(
      `SELECT m.product_id, m.model_name, m.sku_name
       FROM smartphones_database s
       JOIN smartphone_model m ON m.smartphone_model_id = s.smartphone_model_id
       WHERE s.tag_model = ?
       LIMIT 1`,
      [tagModel]
    );
    return rows.length ? toDevice(rows[0]) : null;
  },

  async findDeviceByImei(imei) {
    const [rows] = await pool.query(
      `SELECT m.product_id, m.model_name, m.sku_name, d.distributor_name
       FROM smartphones_database s
       JOIN smartphone_model m ON m.smartphone_model_id = s.smartphone_model_id
       LEFT JOIN distributor d ON d.distributor_id = s.distributor_id
       WHERE s.imei_1 = ?
       LIMIT 1`,
      [imei]
    );
    return rows.length ? toDevice(rows[0]) : null;
  },

  async findSalesByImei(imei) {
    const [rows] = await pool.query(
      'SELECT sales_id, user_id, creation_time FROM sales WHERE imei_1 = ?',
      [imei]
    );
    return rows;
  },

  // Historial de ventas del usuario. creation_time como texto para mostrar
  // exactamente lo guardado en la BD, sin conversiones de zona horaria
  async findByUser(userId) {
    const [rows] = await pool.query(
      `SELECT s.sales_id AS salesId, s.imei_1 AS imei1, s.store_code AS storeCode,
        st.store_name AS storeName, s.product_id AS productId,
        sm.model_name AS modelName, sm.ram, sm.rom,
        s.distributor_name AS distributorName, s.status,
        DATE_FORMAT(s.creation_time, '%Y-%m-%d %H:%i:%s') AS creationTime
      FROM sales s
      LEFT JOIN stores st ON s.store_code = st.store_code
      LEFT JOIN smartphone_model sm ON s.product_id = sm.product_id
      WHERE s.user_id = ?
      ORDER BY s.creation_time DESC`,
      [userId]
    );
    return rows;
  },

  async isStoreAssigned(storeCode, userId) {
    const [rows] = await pool.query(
      'SELECT 1 FROM stores_by_seller WHERE store_code = ? AND user_id = ? LIMIT 1',
      [storeCode, userId]
    );
    return rows.length > 0;
  },

  async create({ user_id, store_code, imei_1, product_id, distributor_name, status }) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      // sales_id no es AUTO_INCREMENT: MAX+1 dentro de la transacción
      const [[{ maxId }]] = await connection.query('SELECT COALESCE(MAX(sales_id), 0) AS maxId FROM sales FOR UPDATE');
      const salesId = Number(maxId) + 1;
      await connection.query(
        "INSERT INTO sales (sales_id, user_id, store_code, imei_1, product_id, distributor_name, status, creation_time) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())",
        [salesId, user_id, store_code, imei_1, product_id, distributor_name, status],
      );
      await connection.commit();
      return { salesId, userId: user_id, storeCode: store_code, imei1: imei_1, productId: product_id, distributorName: distributor_name, status };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },
};
