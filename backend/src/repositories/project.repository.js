import { pool } from '../config/database.js';

const COLUMNS = 'project_id, project_name, start_date, finish_date, status, limiter_per_client, create_time';
const UPDATABLE_FIELDS = ['project_name', 'start_date', 'finish_date', 'status', 'limiter_per_client'];

const toProject = (row) => ({
  projectId: row.project_id,
  projectName: row.project_name,
  startDate: row.start_date,
  finishDate: row.finish_date,
  status: row.status,
  limiterPerClient: row.limiter_per_client,
  createTime: row.create_time,
});

export const projectRepository = {
  async findAll() {
    const [rows] = await pool.query(`SELECT ${COLUMNS} FROM project ORDER BY project_id`);
    const projects = rows.map(toProject);

    // Adjuntar los nombres de modelos disponibles de cada proyecto
    const [modelRows] = await pool.query(
      `SELECT pda.project_id, sm.model_name
       FROM project_device_available pda
       JOIN smartphone_model sm ON sm.smartphone_model_id = pda.smartphone_model_id`
    );
    const namesByProject = {};
    for (const row of modelRows) {
      if (!namesByProject[row.project_id]) namesByProject[row.project_id] = new Set();
      namesByProject[row.project_id].add(row.model_name);
    }
    for (const project of projects) {
      // Set elimina duplicados: un model_name repetido aparece una sola vez
      project.deviceModelNames = namesByProject[project.projectId] ? [...namesByProject[project.projectId]] : [];
    }
    return projects;
  },

  async findById(projectId) {
    const [rows] = await pool.query(`SELECT ${COLUMNS} FROM project WHERE project_id = ?`, [projectId]);
    return rows.length ? toProject(rows[0]) : null;
  },

  // IDs de los modelos de smartphone habilitados para el proyecto
  async findDeviceModelIds(projectId) {
    const [rows] = await pool.query(
      'SELECT smartphone_model_id FROM project_device_available WHERE project_id = ?',
      [projectId]
    );
    return rows.map(r => r.smartphone_model_id);
  },

  // Reemplaza la lista de modelos disponibles del proyecto en una transacción
  async syncDeviceModels(connection, projectId, modelIds) {
    await connection.query('DELETE FROM project_device_available WHERE project_id = ?', [projectId]);
    if (modelIds.length) {
      const values = modelIds.map(id => [projectId, id]);
      await connection.query(
        'INSERT INTO project_device_available (project_id, smartphone_model_id) VALUES ?',
        [values]
      );
    }
  },

  async create({ project_name, start_date, status = 'active', limiter_per_client = 0, device_model_ids = [] }) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [result] = await connection.query(
        'INSERT INTO project (project_name, start_date, status, limiter_per_client, create_time) VALUES (?, ?, ?, ?, ?)',
        [project_name, start_date, status, limiter_per_client, new Date()],
      );
      if (device_model_ids.length) {
        await this.syncDeviceModels(connection, result.insertId, device_model_ids);
      }
      await connection.commit();
      return this.findById(result.insertId);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  async update(projectId, data) {
    const fields = UPDATABLE_FIELDS.filter((field) => data[field] !== undefined);
    const hasDeviceModels = data.device_model_ids !== undefined;

    if (!fields.length && !hasDeviceModels) return this.findById(projectId);

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Verificar existencia por SELECT: affectedRows es 0 cuando los valores
      // no cambian, lo que no significa que el proyecto no exista
      const [exists] = await connection.query('SELECT project_id FROM project WHERE project_id = ?', [projectId]);
      if (exists.length === 0) {
        await connection.rollback();
        return null;
      }

      if (fields.length) {
        await connection.query(
          `UPDATE project SET ${fields.map((field) => `${field} = ?`).join(', ')} WHERE project_id = ?`,
          [...fields.map((field) => data[field]), projectId],
        );
      }
      if (hasDeviceModels) {
        await this.syncDeviceModels(connection, projectId, data.device_model_ids);
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
    return this.findById(projectId);
  },

  async remove(projectId) {
    const [result] = await pool.query('DELETE FROM project WHERE project_id = ?', [projectId]);
    return result.affectedRows > 0;
  },
};
