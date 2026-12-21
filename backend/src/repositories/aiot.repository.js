import { pool } from '../config/database.js';

export const aiotRepository = {
  // Metas mensuales con datos del usuario asignado
  async findMonthlyTargets() {
    const [rows] = await pool.query(
      `SELECT mt.monthly_target_id AS monthlyTargetId, mt.month, mt.target, mt.area,
        u.mi_id AS miId, CONCAT(up.first_name, ' ', up.last_name) AS userName
      FROM monthly_target mt
      LEFT JOIN user u ON u.user_id = mt.user_id
      LEFT JOIN user_profile up ON up.user_id = mt.user_id
      ORDER BY mt.month, userName`
    );
    return rows;
  },

  // Catalogo de modelos AIOT
  async findAiotModels() {
    const [rows] = await pool.query(
      `SELECT aiot_model_id AS aiotModelId, product_id AS productId, name_model AS nameModel, box_code AS boxCode
      FROM aiot_model
      ORDER BY name_model`
    );
    return rows;
  },

  // Tiendas AIOT con el usuario responsable
  async findStoresAiot() {
    const [rows] = await pool.query(
      `SELECT sa.stores_aiot_id AS storesAiotId, sa.store_name AS storeName, sa.city,
        sa.capacity, sa.category, sa.best_model AS bestModel,
        u.mi_id AS miId, CONCAT(up.first_name, ' ', up.last_name) AS userName
      FROM stores_aiot sa
      LEFT JOIN user u ON u.user_id = sa.user_id
      LEFT JOIN user_profile up ON up.user_id = sa.user_id
      ORDER BY sa.store_name`
    );
    return rows;
  },

  // Registros ST2 con usuario, modelo y tienda AIOT
  async findSt2Database() {
    const [rows] = await pool.query(
      `SELECT st2.st2_database_id AS st2DatabaseId, st2.qty, st2.create_time AS createTime, st2.photo_evidence AS photoEvidence,
        u.mi_id AS miId, CONCAT(up.first_name, ' ', up.last_name) AS userName,
        am.name_model AS nameModel, am.product_id AS productId,
        sa.store_name AS storeName, sa.city AS storeCity
      FROM st2_database st2
      LEFT JOIN user u ON u.user_id = st2.user_id
      LEFT JOIN user_profile up ON up.user_id = st2.user_id
      LEFT JOIN aiot_model am ON am.aiot_model_id = st2.aiot_model_id
      LEFT JOIN stores_aiot sa ON sa.stores_aiot_id = st2.stores_aiot_id
      ORDER BY st2.create_time DESC`
    );
    return rows;
  },
};
