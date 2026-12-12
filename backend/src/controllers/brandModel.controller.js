import { brandModelRepository } from '../repositories/brandModel.repository.js';
import { HttpError } from '../utils/HttpError.js';

export const brandModelController = {
  async getAll(_req, res) {
    res.json(await brandModelRepository.findAll());
  },

  async create(req, res) {
    const brandModel = await brandModelRepository.create(req.body);
    res.status(201).json(brandModel);
  },

  async update(req, res) {
    const brandModel = await brandModelRepository.update(req.params.brand_model_id, req.body);
    if (!brandModel) throw new HttpError(404, 'Modelo de marca no encontrado');
    res.json(brandModel);
  },

  async remove(req, res) {
    const deleted = await brandModelRepository.remove(req.params.brand_model_id);
    if (!deleted) throw new HttpError(404, 'Modelo de marca no encontrado');
    res.status(204).send();
  },
};
