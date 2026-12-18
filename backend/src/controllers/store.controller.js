import { storeRepository } from '../repositories/store.repository.js';
import { HttpError } from '../utils/HttpError.js';

export const storeController = {
  async getAll(_req, res) {
    res.json(await storeRepository.findAll());
  },

  async getByUserId(req, res) {
    if (req.user.levelUser === 'Eventual') {
      return res.json(await storeRepository.findBySeller(req.user.userId));
    }
    res.json(await storeRepository.findByUserId(req.user.userId));
  },

  async getById(req, res) {
    const store = await storeRepository.findById(req.params.store_code);
    if (!store) throw new HttpError(404, 'Store not found');
    res.json(store);
  },

  async create(req, res) {
    const store = await storeRepository.create(req.body);
    res.status(201).json(store);
  },

  async update(req, res) {
    const store = await storeRepository.update(req.params.store_code, req.body);
    if (!store) throw new HttpError(404, 'Store not found');
    res.json(store);
  },

  async remove(req, res) {
    const { sales, delivered } = await storeRepository.countDependencies(req.params.store_code);
    if (sales > 0 || delivered > 0) {
      const parts = [];
      if (sales > 0) parts.push(`${sales} venta(s)`);
      if (delivered > 0) parts.push(`${delivered} canje(s) de bandeos`);
      throw new HttpError(
        409,
        `No se puede eliminar la tienda porque tiene ${parts.join(' y ')} registrados. Elimina primero esos registros o conserva la tienda.`
      );
    }
    const deleted = await storeRepository.remove(req.params.store_code);
    if (!deleted) throw new HttpError(404, 'Store not found');
    res.status(204).send();
  },

  async bulkCreate(req, res) {
    const result = await storeRepository.bulkCreate(req.body.stores);
    res.status(201).json(result);
  },
};
