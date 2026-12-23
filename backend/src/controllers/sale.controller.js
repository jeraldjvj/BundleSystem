import { pool } from '../config/database.js';
import { saleRepository } from '../repositories/sale.repository.js';
import { HttpError } from '../utils/HttpError.js';
import { isValidImei } from '../utils/imei.js';

const NO_DISTRIBUTOR = 'No distributor';

// Valida el IMEI (Luhn + tag_model registrado) y resuelve modelo y distribuidor
const resolveImei = async (imei) => {
  if (!isValidImei(imei)) {
    throw new HttpError(400, 'IMEI o serial inválido: verifica que los 15 caracteres sean correctos');
  }
  const tagModel = imei.slice(0, 8);
  const tagModels = await saleRepository.findTagModels();
  if (!tagModels.has(tagModel)) {
    throw new HttpError(404, 'El IMEI 1 o Número de Serie no corresponde a ningún modelo registrado');
  }
  // Si el IMEI exacto está en la base de datos se usa su modelo y su distribuidor
  const device = await saleRepository.findDeviceByImei(imei);
  const model = device || await saleRepository.findModelByTagModel(tagModel);
  return {
    productId: model.productId,
    modelName: model.modelName,
    skuName: model.skuName,
    distributorName: (device?.distributorName || NO_DISTRIBUTOR).slice(0, 45),
  };
};

const formatDate = (date) => {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};

export const saleController = {
  async listMine(req, res) {
    res.json(await saleRepository.findByUser(req.user.userId));
  },

  async listAll(req, res) {
    res.json(await saleRepository.findAll());
  },

  async update(req, res) {
    const sale = await saleRepository.findById(req.params.id);
    if (!sale) throw new HttpError(404, 'Venta no encontrada');
    const { imei_1, store_code, status } = req.body;
    // El IMEI se revalida y se recalculan modelo y distribuidor
    const info = await resolveImei(imei_1);
    await saleRepository.update(req.params.id, {
      imei_1,
      store_code,
      product_id: info.productId,
      distributor_name: info.distributorName,
      status,
    });
    res.json({ message: 'Venta actualizada correctamente' });
  },

  async listRouteSales(req, res) {
    res.json(await saleRepository.findRouteSales(req.user.userId));
  },

  // City Manager supervisa a su equipo; un Trainer (role_title) supervisa al equipo del CM que tiene a cargo
  async listTeamPending(req, res) {
    const [[profile]] = await pool.query(
      'SELECT first_name, last_name, role_title, head_in_charge FROM user_profile WHERE user_id = ?',
      [req.user.userId]
    );
    let cmName = null;
    if (req.user.levelUser === 'City Manager') {
      cmName = `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim();
    } else if ((profile?.role_title || '').toLowerCase() === 'trainer') {
      cmName = (profile?.head_in_charge || '').trim();
    }
    if (!cmName) throw new HttpError(403, 'No tienes permisos para realizar esta acción.');
    res.json(await saleRepository.findTeamPendingSales(cmName));
  },

  async markUploadedXR(req, res) {
    const updated = await saleRepository.markAsUploadedXR(req.user.userId, req.body.sales_ids);
    res.json({ updated });
  },

  async updateDistributors(_req, res) {
    const result = await saleRepository.refreshDistributors();
    res.json(result);
  },

  async remove(req, res) {
    const sale = await saleRepository.findById(req.params.id);
    if (!sale) throw new HttpError(404, 'Venta no encontrada');
    await saleRepository.remove(req.params.id);
    res.json({ message: 'Venta eliminada correctamente' });
  },

  async checkImei(req, res) {
    const info = await resolveImei(req.params.imei);
    const sales = await saleRepository.findSalesByImei(req.params.imei);
    const own = sales.find(s => Number(s.user_id) === Number(req.user.userId));
    if (own) {
      throw new HttpError(409, `Este IMEI ya lo registraste como venta anteriormente el ${formatDate(own.creation_time)}`);
    }
    res.json(info);
  },

  async create(req, res) {
    const { imei_1, store_code } = req.body;
    if (!(await saleRepository.isStoreAssigned(store_code, req.user.userId))) {
      throw new HttpError(403, 'La tienda no está asignada a tu usuario');
    }
    const info = await resolveImei(imei_1);
    const sales = await saleRepository.findSalesByImei(imei_1);
    const own = sales.find(s => Number(s.user_id) === Number(req.user.userId));
    if (own) {
      throw new HttpError(409, `Este IMEI ya lo registraste como venta anteriormente el ${formatDate(own.creation_time)}`);
    }
    // Si otro usuario ya registró este IMEI, la venta se guarda como "Repetido"
    const status = sales.length > 0 ? 'Repetido' : 'Valido';
    const sale = await saleRepository.create({
      user_id: req.user.userId,
      store_code,
      imei_1,
      product_id: info.productId,
      distributor_name: info.distributorName,
      status,
    });
    res.status(201).json({ ...sale, modelName: info.modelName, skuName: info.skuName });
  },
};
