import { pool } from '../config/database.js';

const UPDATABLE_FIELDS = ['brand_model_name', 'brand_id', 'level', 'status'];

const toBrandModel = (row) => ({
  brandModelId: row.brand_model_id,
  brandModelName: row.brand_model_name,
  brandId: row.brand_id,
  level: row.level,
  status: row.status,
  brandName: row.brand_name,
});

const SELECT_JOIN = `SELECT bm.brand_model_id, bm.brand_model_name, bm.brand_id, bm.level, bm.status, b.brand_name
  FROM brand_model bm LEFT JOIN brand b ON bm.brand_id = b.brand_id`;

export const brandModelRepository = {
  async findAll() {
    const [rows] = await pool.query(`${SELECT_JOIN} ORDER BY b.brand_name, bm.brand_model_name`);
    return rows.map(toBrandModel);
  },

  async findById(brandModelId) {
    const [rows] = await pool.query(`${SELECT_JOIN} WHERE bm.brand_model_id = ?`, [brandModelId]);
    return rows.length ? toBrandModel(rows[0]) : null;
  },

  async create({ brand_model_name, brand_id, level, status }) {
    const [[{ nextId }]] = await pool.query(
      'SELECT COALESCE(MAX(brand_model_id), 0) + 1 AS nextId FROM brand_model',
    );
    await pool.query(
      'INSERT INTO brand_model (brand_model_id, brand_model_name, brand_id, level, status) VALUES (?, ?, ?, ?, ?)',
      [nextId, brand_model_name, brand_id, level, status || 'Activo'],
    );
    return this.findById(nextId);
  },

  async update(brandModelId, data) {
    const fields = UPDATABLE_FIELDS.filter((field) => data[field] !== undefined);
    if (fields.length) {
      const [result] = await pool.query(
        `UPDATE brand_model SET ${fields.map((field) => `${field} = ?`).join(', ')} WHERE brand_model_id = ?`,
        [...fields.map((field) => data[field]), brandModelId],
      );
      if (result.affectedRows === 0) return null;
    }
    return this.findById(brandModelId);
  },

  async remove(brandModelId) {
    const [result] = await pool.query('DELETE FROM brand_model WHERE brand_model_id = ?', [brandModelId]);
    return result.affectedRows > 0;
  },
};
