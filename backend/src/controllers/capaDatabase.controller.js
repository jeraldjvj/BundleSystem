import { capaDatabaseRepository } from '../repositories/capaDatabase.repository.js';

export const capaDatabaseController = {
  async getAll(_req, res) {
    res.json(await capaDatabaseRepository.findAll());
  },
};
