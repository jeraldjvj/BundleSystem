import { brandRepository } from '../repositories/brand.repository.js';
import { HttpError } from '../utils/HttpError.js';

export const brandController = {
  async getAll(_req, res) {
    res.json(await brandRepository.findAll());
  },

  async create(req, res) {
    const brand = await brandRepository.create(req.body);
    res.status(201).json(brand);
  },

  async update(req, res) {
    const brand = await brandRepository.update(req.params.brand_id, req.body);
    if (!brand) throw new HttpError(404, 'Marca no encontrada');
    res.json(brand);
  },

  async remove(req, res) {
    const deleted = await brandRepository.remove(req.params.brand_id);
    if (!deleted) throw new HttpError(404, 'Marca no encontrada');
    res.status(204).send();
  },
};
