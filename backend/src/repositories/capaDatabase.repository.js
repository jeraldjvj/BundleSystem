import { pool } from '../config/database.js';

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
});

const SELECT_JOIN = `SELECT cd.capa_database_id, cd.brand_model_id, cd.capa_stores_id, cd.qty_sales, cd.date, cd.week,
    bm.brand_model_name, b.brand_name,
    TRIM(CONCAT(COALESCE(up.first_name, ''), ' ', COALESCE(up.last_name, ''))) AS user_name,
    st.store_name, st.store_code
  FROM capa_database cd
  LEFT JOIN brand_model bm ON cd.brand_model_id = bm.brand_model_id
  LEFT JOIN brand b ON bm.brand_id = b.brand_id
  LEFT JOIN capa_stores cs ON cd.capa_stores_id = cs.capa_stores_id
  LEFT JOIN user_profile up ON cs.user_id = up.user_id
  LEFT JOIN stores st ON cs.store_code = st.store_code`;

export const capaDatabaseRepository = {
  async findAll() {
    const [rows] = await pool.query(`${SELECT_JOIN} ORDER BY cd.date DESC, cd.capa_database_id DESC`);
    return rows.map(toCapaDatabase);
  },
};
