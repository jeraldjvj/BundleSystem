import { pool } from '../config/database.js';

// Ano ISO de la semana a la que pertenece una fecha (YYYY-MM-DD):
// es el ano del jueves de esa semana, asi W52 de dic-2026 sigue siendo 2026 aunque se llene en ene-2027
const isoYearFromDate = (dateStr) => {
  const [y, m, d] = String(dateStr).slice(0, 10).split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  return date.getUTCFullYear();
};

const toCapaDatabase = (row) => ({
  capaDatabaseId: row.capa_database_id,
  brandModelId: row.brand_model_id,
  brandModelName: row.brand_model_name,
  brandName: row.brand_name,
  capaStoresId: row.capa_stores_id,
  userName: row.user_name,
  storeName: row.store_name,
  storeCode: row.store_code,
  qtySales: row.qty_sales,
  date: row.date,
  week: row.week,
  year: row.year,
  city: row.city,
  capacity: row.capacity,
  category: row.category,
  miId: row.mi_id,
  level: row.level,
});

const SELECT_JOIN = `SELECT cd.capa_database_id, cd.brand_model_id, cd.capa_stores_id, cd.qty_sales, cd.date, cd.week, cd.year,
    bm.brand_model_name, bm.level, b.brand_name, COALESCE(uc.mi_id, u.mi_id) AS mi_id,
    TRIM(CONCAT(COALESCE(upc.first_name, up.first_name, ''), ' ', COALESCE(upc.last_name, up.last_name, ''))) AS user_name,
    st.store_name, st.store_code, st.city, st.capacity, st.category
  FROM capa_database cd
  LEFT JOIN brand_model bm ON cd.brand_model_id = bm.brand_model_id
  LEFT JOIN brand b ON bm.brand_id = b.brand_id
  LEFT JOIN capa_stores cs ON cd.capa_stores_id = cs.capa_stores_id
  LEFT JOIN user_profile up ON cs.user_id = up.user_id
  LEFT JOIN user u ON cs.user_id = u.user_id
  LEFT JOIN user_profile upc ON cd.user_id = upc.user_id
  LEFT JOIN user uc ON cd.user_id = uc.user_id
  LEFT JOIN stores st ON cs.store_code = st.store_code`;

const LEVEL_NAMES = ['Entry-level', 'Mid-range', 'Upper mid-range', 'High-end', 'Ultra-high-end', 'General'];
const normalizeLevelName = (level) => {
  const norm = String(level || '').trim().toLowerCase().replace(/\s+/g, ' ');
  return LEVEL_NAMES.find((l) => l.toLowerCase() === norm) || 'General';
};

export const capaDatabaseRepository = {
  async findWeeklyEntries(capaStoresId, week) {
    const [rows] = await pool.query(
      'SELECT brand_model_id, qty_sales FROM capa_database WHERE capa_stores_id = ? AND week = ?',
      [capaStoresId, week],
    );
    return rows.map((row) => ({ brandModelId: row.brand_model_id, qtySales: row.qty_sales }));
  },

  async findAvailableWeeks() {
    const [rows] = await pool.query(
      'SELECT DISTINCT week, year FROM capa_database ORDER BY year DESC, week DESC',
    );
    return rows.map((row) => ({ week: row.week, year: row.year }));
  },

  async findStoreIdsWithWeeklyEntries(userId, week) {
    const [rows] = await pool.query(
      `SELECT DISTINCT cd.capa_stores_id AS capaStoresId
       FROM capa_database cd
       JOIN capa_stores cs ON cd.capa_stores_id = cs.capa_stores_id
       WHERE cs.user_id = ? AND cd.week = ?`,
      [userId, week],
    );
    return rows.map((row) => row.capaStoresId);
  },

  async saveWeeklyEntries(capaStoresId, week, date, entries, userId) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [existing] = await connection.query(
        'SELECT capa_database_id, brand_model_id FROM capa_database WHERE capa_stores_id = ? AND week = ? FOR UPDATE',
        [capaStoresId, week],
      );
      const existingByModel = new Map(existing.map((row) => [Number(row.brand_model_id), row.capa_database_id]));
      const [[{ nextId }]] = await connection.query(
        'SELECT COALESCE(MAX(capa_database_id), 0) + 1 AS nextId FROM capa_database FOR UPDATE',
      );
      let idCounter = Number(nextId);
      for (const entry of entries) {
        const existingId = existingByModel.get(Number(entry.brand_model_id));
        if (existingId) {
          await connection.query(
            'UPDATE capa_database SET qty_sales = ?, date = NOW(), year = ?, user_id = ? WHERE capa_database_id = ?',
            [entry.qty_sales, isoYearFromDate(date), userId, existingId],
          );
        } else {
          await connection.query(
            'INSERT INTO capa_database (capa_database_id, brand_model_id, capa_stores_id, qty_sales, date, week, year, user_id) VALUES (?, ?, ?, ?, NOW(), ?, ?, ?)',
            [idCounter, entry.brand_model_id, capaStoresId, entry.qty_sales, week, isoYearFromDate(date), userId],
          );
          idCounter += 1;
        }
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  async findById(capaDatabaseId) {
    const [rows] = await pool.query(`${SELECT_JOIN} WHERE cd.capa_database_id = ?`, [capaDatabaseId]);
    return rows.length ? toCapaDatabase(rows[0]) : null;
  },

  async update(capaDatabaseId, data) {
    const fields = ['qty_sales', 'week'].filter((f) => data[f] !== undefined);
    const values = fields.map((f) => data[f]);
    const sets = fields.map((f) => `${f} = ?`);
    // la fecha siempre refleja el momento de la ultima actualizacion
    sets.push('date = NOW()');
    const [result] = await pool.query(
      `UPDATE capa_database SET ${sets.join(', ')} WHERE capa_database_id = ?`,
      [...values, capaDatabaseId],
    );
    if (result.affectedRows === 0) return null;
    return this.findById(capaDatabaseId);
  },

  async remove(capaDatabaseId) {
    const [result] = await pool.query('DELETE FROM capa_database WHERE capa_database_id = ?', [capaDatabaseId]);
    return result.affectedRows > 0;
  },

  async findCapaReport(week, { userId, levelUser } = {}) {
    // City Manager solo ve las tiendas de los usuarios a su cargo (head_in_charge)
    const scoped = levelUser === 'City Manager';
    const scopeSql = scoped
      ? ` AND (cs.user_id = ? OR up.head_in_charge = (SELECT CONCAT(up2.first_name, ' ', up2.last_name) FROM user_profile up2 WHERE up2.user_id = ?))`
      : '';
    const params = scoped ? [week, userId, userId] : [week];
    const [rows] = await pool.query(
      `SELECT cs.capa_stores_id, cs.store_code, st.store_name, st.city,
        TRIM(CONCAT(COALESCE(up.first_name, ''), ' ', COALESCE(up.last_name, ''))) AS user_name,
        b.brand_name, bm.level, COALESCE(SUM(cd.qty_sales), 0) AS qty
      FROM capa_stores cs
      LEFT JOIN stores st ON cs.store_code = st.store_code
      LEFT JOIN user_profile up ON cs.user_id = up.user_id
      LEFT JOIN capa_database cd ON cd.capa_stores_id = cs.capa_stores_id AND cd.week = ?
      LEFT JOIN brand_model bm ON cd.brand_model_id = bm.brand_model_id
      LEFT JOIN brand b ON bm.brand_id = b.brand_id
      WHERE cs.status = 'Activo'${scopeSql}
      GROUP BY cs.capa_stores_id, cs.store_code, st.store_name, st.city, user_name, b.brand_name, bm.level
      ORDER BY st.city, st.store_name`,
      params,
    );
    const byStore = new Map();
    rows.forEach((row) => {
      const id = row.capa_stores_id;
      if (!byStore.has(id)) {
        byStore.set(id, {
          capaStoresId: id,
          storeCode: row.store_code,
          storeName: row.store_name,
          city: row.city || 'Sin ciudad',
          userName: row.user_name,
          brands: {},
          levels: {},
          brandLevels: {},
          total: 0,
        });
      }
      const entry = byStore.get(id);
      if (row.brand_name) {
        entry.brands[row.brand_name] = (entry.brands[row.brand_name] || 0) + Number(row.qty);
        entry.total += Number(row.qty);
      }
      if (row.level) {
        const lvl = normalizeLevelName(row.level);
        entry.levels[lvl] = (entry.levels[lvl] || 0) + Number(row.qty);
        if (row.brand_name) {
          if (!entry.brandLevels[row.brand_name]) entry.brandLevels[row.brand_name] = {};
          entry.brandLevels[row.brand_name][lvl] = (entry.brandLevels[row.brand_name][lvl] || 0) + Number(row.qty);
        }
      }
    });
    return [...byStore.values()].map((entry) => ({ ...entry, hasData: Object.keys(entry.brands).length > 0 }));
  },

  async bulkImport(rows, userId) {
    // mapas de resolucion en memoria
    const [storeRows] = await pool.query('SELECT capa_stores_id, store_code FROM capa_stores');
    const storeByCode = new Map();
    storeRows.forEach((r) => {
      // si hay varias asignaciones para el mismo store_code, se usa la mas reciente (mayor id)
      const key = String(r.store_code).trim().toLowerCase();
      if (!storeByCode.has(key) || Number(r.capa_stores_id) > Number(storeByCode.get(key))) {
        storeByCode.set(key, Number(r.capa_stores_id));
      }
    });
    const [modelRows] = await pool.query(
      `SELECT bm.brand_model_id, bm.brand_model_name, b.brand_name
       FROM brand_model bm JOIN brand b ON bm.brand_id = b.brand_id`,
    );
    const modelByName = new Map();
    modelRows.forEach((r) => {
      const key = `${r.brand_name.trim().toLowerCase()}|${r.brand_model_name.trim().toLowerCase()}`;
      modelByName.set(key, Number(r.brand_model_id));
    });

    const result = { inserted: 0, updated: 0, errors: [] };
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [[{ nextId }]] = await connection.query(
        'SELECT COALESCE(MAX(capa_database_id), 0) + 1 AS nextId FROM capa_database FOR UPDATE',
      );
      let idCounter = Number(nextId);
      for (let i = 0; i < rows.length; i += 1) {
        const row = rows[i];
        const rowNum = i + 2; // +2: fila de encabezado + indice base 1 en excel
        const capaStoresId = storeByCode.get(row.store_code.trim().toLowerCase());
        if (!capaStoresId) {
          result.errors.push({ row: rowNum, reason: `Tienda no encontrada en CAPA: ${row.store_code}` });
          continue;
        }
        const modelKey = `${row.brand_name.trim().toLowerCase()}|${row.model_name.trim().toLowerCase()}`;
        const brandModelId = modelByName.get(modelKey);
        if (!brandModelId) {
          result.errors.push({ row: rowNum, reason: `Modelo no encontrado: ${row.brand_name} ${row.model_name}` });
          continue;
        }
        const year = row.year;
        const [existing] = await connection.query(
          'SELECT capa_database_id FROM capa_database WHERE capa_stores_id = ? AND week = ? AND year = ? AND brand_model_id = ? LIMIT 1',
          [capaStoresId, row.week, year, brandModelId],
        );
        if (existing.length) {
          await connection.query(
            'UPDATE capa_database SET qty_sales = ?, date = NOW(), user_id = ? WHERE capa_database_id = ?',
            [row.qty_sales, userId, existing[0].capa_database_id],
          );
          result.updated += 1;
        } else {
          await connection.query(
            'INSERT INTO capa_database (capa_database_id, brand_model_id, capa_stores_id, qty_sales, date, week, year, user_id) VALUES (?, ?, ?, ?, NOW(), ?, ?, ?)',
            [idCounter, brandModelId, capaStoresId, row.qty_sales, row.week, year, userId],
          );
          idCounter += 1;
          result.inserted += 1;
        }
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
    return result;
  },

  async findAll() {
    const [rows] = await pool.query(`${SELECT_JOIN} ORDER BY cd.date DESC, cd.capa_database_id DESC`);
    return rows.map(toCapaDatabase);
  },
};
