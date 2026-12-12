import { capaStoreRepository } from '../repositories/capaStore.repository.js';
import { HttpError } from '../utils/HttpError.js';

export const capaStoreController = {
  async getAll(_req, res) {
    res.json(await capaStoreRepository.findAll());
  },

  async getMine(req, res) {
    res.json(await capaStoreRepository.findByUserId(req.user.userId ?? req.user.user_id));
  },

  async create(req, res) {
    const capaStore = await capaStoreRepository.create(req.body);
    res.status(201).json(capaStore);
  },

  async update(req, res) {
    const capaStore = await capaStoreRepository.update(req.params.capa_stores_id, req.body);
    if (!capaStore) throw new HttpError(404, 'Tienda CAPA no encontrada');
    res.json(capaStore);
  },

  async remove(req, res) {
    const deleted = await capaStoreRepository.remove(req.params.capa_stores_id);
    if (!deleted) throw new HttpError(404, 'Tienda CAPA no encontrada');
    res.status(204).send();
  },
};
