import { storesInRouteRepository } from '../repositories/storesInRoute.repository.js';
import { HttpError } from '../utils/HttpError.js';

export const storesInRouteController = {
  async getAll(_req, res) {
    res.json(await storesInRouteRepository.findAll());
  },

  async getMine(req, res) {
    res.json(await storesInRouteRepository.findByUserId(req.user.userId));
  },

  async update(req, res) {
    const entry = await storesInRouteRepository.update(req.params.stores_in_route_id, req.body);
    if (!entry) throw new HttpError(404, 'Registro no encontrado');
    res.json(entry);
  },

  async remove(req, res) {
    const deleted = await storesInRouteRepository.remove(req.params.stores_in_route_id);
    if (!deleted) throw new HttpError(404, 'Registro no encontrado');
    res.status(204).send();
  },

  async bulkUpsert(req, res) {
    const result = await storesInRouteRepository.bulkUpsert(req.body.entries);
    res.json(result);
  },
};
