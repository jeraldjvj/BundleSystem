import { pool } from '../config/database.js';

const COLUMNS = 'smartphone_model_id, product_id, model_name, sku_name, ram, rom, color_eng';
const UPDATABLE_FIELDS = ['product_id', 'model_name', 'sku_name', 'ram', 'rom', 'color_eng'];

const toSmartphoneModel = (row) => ({
  smartphoneModelId: row.smartphone_model_id,
  productId: row.product_id,
  modelName: row.model_name,
  skuName: row.sku_name,
  ram: row.ram,
  rom: row.rom,
  colorEng: row.color_eng,
});

export const smartphoneModelRepository = {
  async findAll() {
    const [rows] = await pool.query(`SELECT ${COLUMNS} FROM smartphone_model ORDER BY smartphone_model_id`);
    return rows.map(toSmartphoneModel);
  },

  async findById(smartphoneModelId) {
    const [rows] = await pool.query(`SELECT ${COLUMNS} FROM smartphone_model WHERE smartphone_model_id = ?`, [smartphoneModelId]);
    return rows.length ? toSmartphoneModel(rows[0]) : null;
  },

  async create({ product_id, model_name, sku_name, ram, rom, color_eng }) {
    const [result] = await pool.query(
      'INSERT INTO smartphone_model (product_id, model_name, sku_name, ram, rom, color_eng) VALUES (?, ?, ?, ?, ?, ?)',
      [product_id, model_name, sku_name, ram, rom, color_eng],
    );
    return this.findById(result.insertId);
  },

  async update(smartphoneModelId, data) {
    const fields = UPDATABLE_FIELDS.filter((field) => data[field] !== undefined);
    if (fields.length) {
      const [result] = await pool.query(
        `UPDATE smartphone_model SET ${fields.map((field) => `${field} = ?`).join(', ')} WHERE smartphone_model_id = ?`,
        [...fields.map((field) => data[field]), smartphoneModelId],
      );
      if (result.affectedRows === 0) return null;
    }
    return this.findById(smartphoneModelId);
  },

  async bulkCreate(models) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Verificar product_ids duplicados existentes
      const productIds = models.map(m => m.product_id);
      const [existing] = await connection.query(
        'SELECT product_id FROM smartphone_model WHERE product_id IN (?)',
        [productIds]
      );
      const existingSet = new Set(existing.map(row => row.product_id));

      // Filtrar solo los que no existen
      const toInsert = models.filter(m => !existingSet.has(m.product_id));

      if (toInsert.length === 0) {
        await connection.rollback();
        return { created: 0, skipped: models.length, duplicates: models.length };
      }

      const values = toInsert.map(m => [m.product_id, m.model_name, m.sku_name, m.ram, m.rom, m.color_eng]);
      await connection.query(
        'INSERT INTO smartphone_model (product_id, model_name, sku_name, ram, rom, color_eng) VALUES ?',
        [values]
      );

      await connection.commit();
      return {
        created: toInsert.length,
        skipped: 0,
        duplicates: models.length - toInsert.length,
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  async remove(smartphoneModelId) {
    const [result] = await pool.query('DELETE FROM smartphone_model WHERE smartphone_model_id = ?', [smartphoneModelId]);
    return result.affectedRows > 0;
  },
};
