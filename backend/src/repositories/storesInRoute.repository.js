import { pool } from '../config/database.js';

const toEntry = (row) => ({
  storesInRouteId: row.stores_in_route_id,
  storeCode: row.store_code,
  storeName: row.store_name,
  city: row.city,
  userId: row.user_id,
  miId: row.mi_id,
  userName: row.user_name,
});

const SELECT_JOIN = `SELECT sir.stores_in_route_id, sir.store_code, sir.user_id,
    st.store_name, st.city,
    u.mi_id,
    TRIM(CONCAT(COALESCE(up.first_name, ''), ' ', COALESCE(up.last_name, ''))) AS user_name
  FROM stores_in_route sir
  LEFT JOIN stores st ON sir.store_code = st.store_code
  LEFT JOIN user u ON sir.user_id = u.user_id
  LEFT JOIN user_profile up ON sir.user_id = up.user_id`;

export const storesInRouteRepository = {
  async findAll() {
    const [rows] = await pool.query(`${SELECT_JOIN} ORDER BY sir.store_code`);
    return rows.map(toEntry);
  },

  async findByUserId(userId) {
    const [rows] = await pool.query(`${SELECT_JOIN} WHERE sir.user_id = ? ORDER BY st.store_name`, [userId]);
    return rows.map(toEntry);
  },

  async findById(id) {
    const [rows] = await pool.query(`${SELECT_JOIN} WHERE sir.stores_in_route_id = ?`, [id]);
    return rows.length ? toEntry(rows[0]) : null;
  },

  async update(id, { user_id }) {
    const [result] = await pool.query(
      'UPDATE stores_in_route SET user_id = ? WHERE stores_in_route_id = ?',
      [user_id, id],
    );
    if (result.affectedRows === 0) return null;
    return this.findById(id);
  },

  async remove(id) {
    const [result] = await pool.query('DELETE FROM stores_in_route WHERE stores_in_route_id = ?', [id]);
    return result.affectedRows > 0;
  },

  // Upsert masivo por store_code: si la tienda ya esta en ruta se actualiza el usuario,
  // si no existe el registro se crea. Valida que la tienda y el usuario existan.
  async bulkUpsert(entries) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      let created = 0;
      let updated = 0;
      const errors = [];

      for (const [index, entry] of entries.entries()) {
        const fila = index + 2;
        try {
          const [[store]] = await connection.query(
            'SELECT store_code FROM stores WHERE store_code = ?',
            [entry.store_code]
          );
          if (!store) throw new Error(`La tienda ${entry.store_code} no existe`);

          const [[usr]] = await connection.query(
            'SELECT user_id FROM user WHERE user_id = ?',
            [entry.user_id]
          );
          if (!usr) throw new Error('El usuario no existe');

          const [[existing]] = await connection.query(
            'SELECT stores_in_route_id FROM stores_in_route WHERE store_code = ?',
            [entry.store_code]
          );

          if (existing) {
            await connection.query(
              'UPDATE stores_in_route SET user_id = ? WHERE stores_in_route_id = ?',
              [entry.user_id, existing.stores_in_route_id]
            );
            updated++;
          } else {
            await connection.query(
              'INSERT INTO stores_in_route (store_code, user_id) VALUES (?, ?)',
              [entry.store_code, entry.user_id]
            );
            created++;
          }
        } catch (err) {
          errors.push(`Fila ${fila} (${entry.store_code}): ${err.message}`);
        }
      }

      await connection.commit();
      return { created, updated, errors };
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  },
};
