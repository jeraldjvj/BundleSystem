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

  // Historial de ventas del usuario
  async findByUser(userId) {
    const [rows] = await pool.query(
      `SELECT s.sales_id AS salesId, s.imei_1 AS imei1, s.store_code AS storeCode,
        st.store_name AS storeName, s.product_id AS productId,
        sm.model_name AS modelName, sm.ram, sm.rom,
        s.distributor_name AS distributorName, s.status,
        s.creation_time AS creationTime
      FROM sales s
      LEFT JOIN stores st ON s.store_code = st.store_code
      LEFT JOIN smartphone_model sm ON s.product_id = sm.product_id
      WHERE s.user_id = ?
      ORDER BY s.creation_time DESC`,
      [userId]
    );
    return rows;
  },

  // Detalle de todas las ventas para la página "Detalle de Ventas"
  async findAll() {
    const [rows] = await pool.query(
      `SELECT s.sales_id AS salesId, s.user_id AS userId, s.imei_1 AS imei1,
        s.store_code AS storeCode, st.store_name AS storeName, st.city,
        s.product_id AS productId, sm.model_name AS modelName, sm.ram, sm.rom,
        s.distributor_name AS distributorName, s.status,
        s.creation_time AS creationTime,
        CONCAT(up.first_name, ' ', up.last_name) AS registered_by, u.mi_id,
        CONCAT(fup.first_name, ' ', fup.last_name) AS ffManagerName, fu.mi_id AS ffManagerMiId
      FROM sales s
      LEFT JOIN stores st ON s.store_code = st.store_code
      LEFT JOIN smartphone_model sm ON s.product_id = sm.product_id
      LEFT JOIN user u ON s.user_id = u.user_id
      LEFT JOIN user_profile up ON s.user_id = up.user_id
      LEFT JOIN stores_in_route sir ON sir.store_code = s.store_code
      LEFT JOIN user fu ON sir.user_id = fu.user_id
      LEFT JOIN user_profile fup ON sir.user_id = fup.user_id
      ORDER BY s.creation_time DESC`
    );
    return rows;
  },

  async update(salesId, { imei_1, store_code, product_id, distributor_name, status }) {
    await pool.query(
      'UPDATE sales SET imei_1 = ?, store_code = ?, product_id = ?, distributor_name = ?, status = ? WHERE sales_id = ?',
      [imei_1, store_code, product_id, distributor_name, status, salesId]
    );
  },

  async remove(salesId) {
    await pool.query('DELETE FROM sales WHERE sales_id = ?', [salesId]);
  },

  async findById(salesId) {
    const [rows] = await pool.query('SELECT * FROM sales WHERE sales_id = ?', [salesId]);
    return rows[0] || null;
  },

  // Ventas con status 'Valido' de las tiendas en la ruta del usuario
  async findRouteSales(userId) {
    const [rows] = await pool.query(
      `SELECT s.sales_id AS salesId, s.imei_1 AS imei1, s.distributor_name AS distributorName,
        s.store_code AS storeCode, st.store_name AS storeName, s.creation_time AS creationTime
      FROM sales s
      JOIN stores_in_route sir ON sir.store_code = s.store_code
      LEFT JOIN stores st ON st.store_code = s.store_code
      WHERE sir.user_id = ? AND s.status = 'Valido'
      ORDER BY st.store_name, s.creation_time DESC`,
      [userId]
    );
    return rows;
  },

  // Ventas con status 'Valido' de las tiendas en ruta de los usuarios del equipo de un City Manager
  async findTeamPendingSales(cityManagerId) {
    const [rows] = await pool.query(
      `SELECT s.sales_id AS salesId, s.imei_1 AS imei1, s.distributor_name AS distributorName,
        s.store_code AS storeCode, st.store_name AS storeName, s.creation_time AS creationTime,
        CONCAT(ffup.first_name, ' ', ffup.last_name) AS ffName, ffu.mi_id AS ffMiId
      FROM sales s
      JOIN stores_in_route sir ON sir.store_code = s.store_code
      JOIN user ffu ON ffu.user_id = sir.user_id
      JOIN user_profile ffup ON ffup.user_id = ffu.user_id
      LEFT JOIN stores st ON st.store_code = s.store_code
      WHERE s.status = 'Valido'
        AND ffup.head_in_charge = (
          SELECT CONCAT(cmup.first_name, ' ', cmup.last_name)
          FROM user_profile cmup WHERE cmup.user_id = ?
        )
      ORDER BY ffup.first_name, st.store_name, s.creation_time DESC`,
      [cityManagerId]
    );
    return rows;
  },

  // Marca ventas como 'Subido a XR' solo si son 'Valido' y pertenecen a la ruta del usuario
  async markAsUploadedXR(userId, salesIds) {
    const [result] = await pool.query(
      `UPDATE sales s
       JOIN stores_in_route sir ON sir.store_code = s.store_code AND sir.user_id = ?
       SET s.status = 'Subido a XR'
       WHERE s.sales_id IN (?) AND s.status = 'Valido'`,
      [userId, salesIds]
    );
    return result.affectedRows;
  },

  // Recalcula el distribuidor de todas las ventas cuyo IMEI exista en smartphones_database.
  // affectedRows de MySQL cuenta solo las filas cuyo valor realmente cambio.
  async refreshDistributors() {
    const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM sales');
    const [result] = await pool.query(
      `UPDATE sales s
       JOIN smartphones_database sd ON sd.imei_1 = s.imei_1
       LEFT JOIN distributor d ON d.distributor_id = sd.distributor_id
       SET s.distributor_name = LEFT(COALESCE(d.distributor_name, 'No distributor'), 45)`
    );
    const [[{ matched }]] = await pool.query(
      `SELECT COUNT(*) AS matched FROM sales s
       JOIN smartphones_database sd ON sd.imei_1 = s.imei_1`
    );
    return { total, matched, updated: result.affectedRows };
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
        "INSERT INTO sales (sales_id, user_id, store_code, imei_1, product_id, distributor_name, status, creation_time) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [salesId, user_id, store_code, imei_1, product_id, distributor_name, status, new Date()],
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
