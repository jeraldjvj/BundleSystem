# 1. schema.sql: columna user_id en capa_database
path = 'backend/database/schema.sql'
s = open(path, encoding='utf-8').read()
s = s.replace(
  '''  `week` int NOT NULL,
  `year` year NOT NULL,
  PRIMARY KEY (`capa_database_id`),
  KEY `fk_brand_model_id_idx` (`brand_model_id`),
  KEY `fk_capa_stores_id_idx` (`capa_stores_id`),
  CONSTRAINT `fk_brand_model_id` FOREIGN KEY (`brand_model_id`) REFERENCES `brand_model` (`brand_model_id`),
  CONSTRAINT `fk_capa_stores_id` FOREIGN KEY (`capa_stores_id`) REFERENCES `capa_stores` (`capa_stores_id`)''',
  '''  `week` int NOT NULL,
  `year` year NOT NULL,
  `user_id` bigint NULL DEFAULT NULL,
  PRIMARY KEY (`capa_database_id`),
  KEY `fk_brand_model_id_idx` (`brand_model_id`),
  KEY `fk_capa_stores_id_idx` (`capa_stores_id`),
  KEY `fk_capa_user_id_idx` (`user_id`),
  CONSTRAINT `fk_brand_model_id` FOREIGN KEY (`brand_model_id`) REFERENCES `brand_model` (`brand_model_id`),
  CONSTRAINT `fk_capa_stores_id` FOREIGN KEY (`capa_stores_id`) REFERENCES `capa_stores` (`capa_stores_id`),
  CONSTRAINT `fk_capa_user_id` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`)''')
open(path, 'w', encoding='utf-8').write(s)
print('schema ok')

# 2. repository
path = 'backend/src/repositories/capaDatabase.repository.js'
s = open(path, encoding='utf-8').read()

# SELECT_JOIN: nombre del usuario que hizo el registro, con respaldo al usuario de la tienda
s = s.replace(
'''const SELECT_JOIN = `SELECT cd.capa_database_id, cd.brand_model_id, cd.capa_stores_id, cd.qty_sales, cd.date, cd.week, cd.year,
    bm.brand_model_name, bm.level, b.brand_name, u.mi_id,
    TRIM(CONCAT(COALESCE(up.first_name, ''), ' ', COALESCE(up.last_name, ''))) AS user_name,
    st.store_name, st.store_code, st.city
  FROM capa_database cd
  LEFT JOIN brand_model bm ON cd.brand_model_id = bm.brand_model_id
  LEFT JOIN brand b ON bm.brand_id = b.brand_id
  LEFT JOIN capa_stores cs ON cd.capa_stores_id = cs.capa_stores_id
  LEFT JOIN user_profile up ON cs.user_id = up.user_id
  LEFT JOIN user u ON cs.user_id = u.user_id
  LEFT JOIN stores st ON cs.store_code = st.store_code`;''',
'''const SELECT_JOIN = `SELECT cd.capa_database_id, cd.brand_model_id, cd.capa_stores_id, cd.qty_sales, cd.date, cd.week, cd.year,
    bm.brand_model_name, bm.level, b.brand_name, COALESCE(uc.mi_id, u.mi_id) AS mi_id,
    TRIM(CONCAT(COALESCE(upc.first_name, up.first_name, ''), ' ', COALESCE(upc.last_name, up.last_name, ''))) AS user_name,
    st.store_name, st.store_code, st.city
  FROM capa_database cd
  LEFT JOIN brand_model bm ON cd.brand_model_id = bm.brand_model_id
  LEFT JOIN brand b ON bm.brand_id = b.brand_id
  LEFT JOIN capa_stores cs ON cd.capa_stores_id = cs.capa_stores_id
  LEFT JOIN user_profile up ON cs.user_id = up.user_id
  LEFT JOIN user u ON cs.user_id = u.user_id
  LEFT JOIN user_profile upc ON cd.user_id = upc.user_id
  LEFT JOIN user uc ON cd.user_id = uc.user_id
  LEFT JOIN stores st ON cs.store_code = st.store_code`;''')

# saveWeeklyEntries: guardar quien hace el registro
s = s.replace(
  '  async saveWeeklyEntries(capaStoresId, week, date, entries) {',
  '  async saveWeeklyEntries(capaStoresId, week, date, entries, userId) {')
s = s.replace(
  "'UPDATE capa_database SET qty_sales = ?, date = ?, year = ? WHERE capa_database_id = ?',\n            [entry.qty_sales, date, isoYearFromDate(date), existingId],",
  "'UPDATE capa_database SET qty_sales = ?, date = ?, year = ?, user_id = ? WHERE capa_database_id = ?',\n            [entry.qty_sales, date, isoYearFromDate(date), userId, existingId],")
s = s.replace(
  "'INSERT INTO capa_database (capa_database_id, brand_model_id, capa_stores_id, qty_sales, date, week, year) VALUES (?, ?, ?, ?, ?, ?, ?)',\n            [idCounter, entry.brand_model_id, capaStoresId, entry.qty_sales, date, week, isoYearFromDate(date)],",
  "'INSERT INTO capa_database (capa_database_id, brand_model_id, capa_stores_id, qty_sales, date, week, year, user_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',\n            [idCounter, entry.brand_model_id, capaStoresId, entry.qty_sales, date, week, isoYearFromDate(date), userId],")
open(path, 'w', encoding='utf-8').write(s)
print('repository ok')

# 3. controller: pasar el usuario autenticado
path = 'backend/src/controllers/capaDatabase.controller.js'
s = open(path, encoding='utf-8').read()
s = s.replace(
  'await capaDatabaseRepository.saveWeeklyEntries(Number(capa_stores_id), Number(week), date, entries);',
  'await capaDatabaseRepository.saveWeeklyEntries(Number(capa_stores_id), Number(week), date, entries, req.user.userId);')
open(path, 'w', encoding='utf-8').write(s)
print('controller ok')
