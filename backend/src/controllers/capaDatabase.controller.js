import { capaDatabaseRepository } from '../repositories/capaDatabase.repository.js';
import { capaStoreRepository } from '../repositories/capaStore.repository.js';
import { HttpError } from '../utils/HttpError.js';

const assertStoreAccess = async (capaStoresId, user) => {
  const store = await capaStoreRepository.findById(capaStoresId);
  if (!store) throw new HttpError(404, 'Tienda CAPA no encontrada');
  const isOfficeManager = user.levelUser === 'Office Manager' || user.levelUser === 'admin';
  if (!isOfficeManager && Number(store.userId) !== Number(user.userId)) {
    throw new HttpError(403, 'No tienes asignada esta tienda CAPA');
  }
  return store;
};

export const capaDatabaseController = {
  async getAll(_req, res) {
    res.json(await capaDatabaseRepository.findAll());
  },

  async getAvailableWeeks(_req, res) {
    res.json(await capaDatabaseRepository.findAvailableWeeks());
  },

  async getWeeklyEntries(req, res) {
    const capaStoresId = Number(req.query.capa_stores_id);
    const week = Number(req.query.week);
    await assertStoreAccess(capaStoresId, req.user);
    res.json(await capaDatabaseRepository.findWeeklyEntries(capaStoresId, week));
  },

  async getWeeklySummary(req, res) {
    const week = Number(req.query.week);
    res.json(await capaDatabaseRepository.findStoreIdsWithWeeklyEntries(req.user.userId, week));
  },

  async getCapaReport(req, res) {
    const week = Number(req.query.week);
    if (!week || week < 1 || week > 53) throw new HttpError(400, 'Semana inválida');
    res.json(await capaDatabaseRepository.findCapaReport(week, req.user));
  },

  async update(req, res) {
    const record = await capaDatabaseRepository.update(req.params.capa_database_id, req.body);
    if (!record) throw new HttpError(404, 'Registro no encontrado');
    res.json(record);
  },

  async remove(req, res) {
    const deleted = await capaDatabaseRepository.remove(req.params.capa_database_id);
    if (!deleted) throw new HttpError(404, 'Registro no encontrado');
    res.status(204).send();
  },

  async importRows(req, res) {
    const result = await capaDatabaseRepository.bulkImport(req.body.rows, req.user.userId);
    res.json(result);
  },

  async saveWeekly(req, res) {
    const { capa_stores_id, week, date, entries } = req.body;
    await assertStoreAccess(Number(capa_stores_id), req.user);
    await capaDatabaseRepository.saveWeeklyEntries(Number(capa_stores_id), Number(week), date, entries, req.user.userId);
    res.json(await capaDatabaseRepository.findWeeklyEntries(Number(capa_stores_id), Number(week)));
  },
};
