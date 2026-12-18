import { pool } from '../config/database.js';

const COLUMNS = 's.store_code, s.user_id, s.store_name, s.city, s.capacity, s.category, u.mi_id, CONCAT(up.first_name, \' \', up.last_name) as user_full_name, u.email';
const UPDATABLE_FIELDS = ['user_id', 'store_name', 'city', 'capacity', 'category'];

const toStore = (row) => ({
  storeCode: row.store_code,
  userId: row.user_id,
  storeName: row.store_name,
  city: row.city,
  capacity: row.capacity,
  category: row.category,
  miId: row.mi_id,
  userFullName: row.user_full_name,
  userEmail: row.email,
});

export const storeRepository = {
  async findAll() {
    const [rows] = await pool.query(
      `SELECT ${COLUMNS} FROM stores s LEFT JOIN user u ON s.user_id = u.user_id LEFT JOIN user_profile up ON u.user_id = up.user_id ORDER BY s.store_code`
    );
    return rows.map(toStore);
  },

  async findByUserId(userId) {
    const [rows] = await pool.query(
      `SELECT ${COLUMNS} FROM stores s LEFT JOIN user u ON s.user_id = u.user_id LEFT JOIN user_profile up ON u.user_id = up.user_id WHERE s.user_id = ? ORDER BY s.store_name`,
      [userId]
    );
    return rows.map(toStore);
  },

  // Tiendas asignadas a un usuario Eventual (tabla stores_by_seller)
  async findBySeller(userId) {
    const [rows] = await pool.query(
      `SELECT ${COLUMNS} FROM stores_by_seller sbs JOIN stores s ON s.store_code = sbs.store_code LEFT JOIN user u ON s.user_id = u.user_id LEFT JOIN user_profile up ON u.user_id = up.user_id WHERE sbs.user_id = ? ORDER BY s.store_name`,
      [userId]
    );
    return rows.map(toStore);
  },

  async findById(storeCode) {
    const [rows] = await pool.query(
      `SELECT ${COLUMNS} FROM stores s LEFT JOIN user u ON s.user_id = u.user_id LEFT JOIN user_profile up ON u.user_id = up.user_id WHERE s.store_code = ?`,
      [storeCode]
    );
    return rows.length ? toStore(rows[0]) : null;
  },

  async create({ store_code, user_id, store_name, city, capacity, category }) {
    const [result] = await pool.query(
      'INSERT INTO stores (store_code, user_id, store_name, city, capacity, category) VALUES (?, ?, ?, ?, ?, ?)',
      [store_code, user_id, store_name, city, capacity, category],
    );
    return this.findById(store_code);
  },

  async update(storeCode, data) {
    const fields = UPDATABLE_FIELDS.filter((field) => data[field] !== undefined);
    if (fields.length) {
      const [result] = await pool.query(
        `UPDATE stores SET ${fields.map((field) => `${field} = ?`).join(', ')} WHERE store_code = ?`,
        [...fields.map((field) => data[field]), storeCode],
      );
      if (result.affectedRows === 0) return null;
    }
    return this.findById(storeCode);
  },

  async remove(storeCode) {
    const [result] = await pool.query('DELETE FROM stores WHERE store_code = ?', [storeCode]);
    return result.affectedRows > 0;
  },

  // Cuenta ventas y canjes (bandeos entregados) registrados con la tienda
  async countDependencies(storeCode) {
    const [[salesRow]] = await pool.query(
      'SELECT COUNT(*) AS total FROM sales WHERE store_code = ?',
      [storeCode]
    );
    const [[deliveredRow]] = await pool.query(
      'SELECT COUNT(*) AS total FROM bundle_delivered WHERE store_code = ?',
      [storeCode]
    );
    return { sales: salesRow.total, delivered: deliveredRow.total };
  },

  async bulkCreate(stores) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Verificar store_codes duplicados existentes
      const storeCodes = stores.map(s => s.store_code);
      const [existingCodes] = await connection.query(
        'SELECT store_code FROM stores WHERE store_code IN (?)',
        [storeCodes]
      );
      const existingSet = new Set(existingCodes.map(row => row.store_code));

      // Filtrar solo los que no existen
      const toInsert = stores.filter(s => !existingSet.has(s.store_code));

      if (toInsert.length === 0) {
        await connection.rollback();
        return { created: 0, skipped: 0, duplicates: stores.length };
      }

      // Insertar en lote
      const values = toInsert.map(s => [
        s.store_code,
        s.user_id,
        s.store_name,
        s.city,
        s.capacity,
        s.category
      ]);

      await connection.query(
        'INSERT INTO stores (store_code, user_id, store_name, city, capacity, category) VALUES ?',
        [values]
      );

      await connection.commit();
      return {
        created: toInsert.length,
        skipped: 0,
        duplicates: stores.length - toInsert.length
      };
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  },
};
