import { pool } from '../config/database.js';

const COLUMNS = 'brand_id, brand_name, logo';
const UPDATABLE_FIELDS = ['brand_name', 'logo'];

const toBrand = (row) => ({
  brandId: row.brand_id,
  brandName: row.brand_name,
  logo: row.logo,
});

export const brandRepository = {
  async findAll() {
    const [rows] = await pool.query(`SELECT ${COLUMNS} FROM brand ORDER BY brand_name`);
    return rows.map(toBrand);
  },

  async findById(brandId) {
    const [rows] = await pool.query(`SELECT ${COLUMNS} FROM brand WHERE brand_id = ?`, [brandId]);
    return rows.length ? toBrand(rows[0]) : null;
  },

  async create({ brand_name, logo }) {
    const [[{ nextId }]] = await pool.query(
      'SELECT COALESCE(MAX(brand_id), 0) + 1 AS nextId FROM brand',
    );
    await pool.query(
      'INSERT INTO brand (brand_id, brand_name, logo) VALUES (?, ?, ?)',
      [nextId, brand_name, logo || ''],
    );
    return this.findById(nextId);
  },

  async update(brandId, data) {
    const fields = UPDATABLE_FIELDS.filter((field) => data[field] !== undefined);
    if (fields.length) {
      const [result] = await pool.query(
        `UPDATE brand SET ${fields.map((field) => `${field} = ?`).join(', ')} WHERE brand_id = ?`,
        [...fields.map((field) => data[field]), brandId],
      );
      if (result.affectedRows === 0) return null;
    }
    return this.findById(brandId);
  },

  async remove(brandId) {
    const [result] = await pool.query('DELETE FROM brand WHERE brand_id = ?', [brandId]);
    return result.affectedRows > 0;
  },
};
