import { pool } from '../config/database.js';

const UPDATABLE_FIELDS = ['user_id', 'store_code', 'best_brand', 'status'];

const toCapaStore = (row) => ({
  capaStoresId: row.capa_stores_id,
  userId: row.user_id,
  userName: row.user_name,
  storeCode: row.store_code,
  storeName: row.store_name,
  bestBrand: row.best_brand,
  status: row.status,
});

const SELECT_JOIN = `SELECT cs.capa_stores_id, cs.user_id, cs.store_code, cs.best_brand, cs.status,
    TRIM(CONCAT(COALESCE(up.first_name, ''), ' ', COALESCE(up.last_name, ''))) AS user_name,
    st.store_name
  FROM capa_stores cs
  LEFT JOIN user_profile up ON cs.user_id = up.user_id
  LEFT JOIN stores st ON cs.store_code = st.store_code`;

export const capaStoreRepository = {
  async findAll() {
    const [rows] = await pool.query(`${SELECT_JOIN} ORDER BY cs.capa_stores_id`);
    return rows.map(toCapaStore);
  },

  async findByUserId(userId) {
    const [rows] = await pool.query(`${SELECT_JOIN} WHERE cs.user_id = ? AND cs.status = 'Activo' ORDER BY st.store_name`, [userId]);
    return rows.map(toCapaStore);
  },

  async findById(capaStoresId) {
    const [rows] = await pool.query(`${SELECT_JOIN} WHERE cs.capa_stores_id = ?`, [capaStoresId]);
    return rows.length ? toCapaStore(rows[0]) : null;
  },

  async create({ user_id, store_code, best_brand, status }) {
    const [[{ nextId }]] = await pool.query(
      'SELECT COALESCE(MAX(capa_stores_id), 0) + 1 AS nextId FROM capa_stores',
    );
    await pool.query(
      'INSERT INTO capa_stores (capa_stores_id, user_id, store_code, best_brand, status) VALUES (?, ?, ?, ?, ?)',
      [nextId, user_id, store_code, best_brand, status],
    );
    return this.findById(nextId);
  },

  async update(capaStoresId, data) {
    const fields = UPDATABLE_FIELDS.filter((field) => data[field] !== undefined);
    if (fields.length) {
      const [result] = await pool.query(
        `UPDATE capa_stores SET ${fields.map((field) => `${field} = ?`).join(', ')} WHERE capa_stores_id = ?`,
        [...fields.map((field) => data[field]), capaStoresId],
      );
      if (result.affectedRows === 0) return null;
    }
    return this.findById(capaStoresId);
  },

  async remove(capaStoresId) {
    const [result] = await pool.query('DELETE FROM capa_stores WHERE capa_stores_id = ?', [capaStoresId]);
    return result.affectedRows > 0;
  },
};
