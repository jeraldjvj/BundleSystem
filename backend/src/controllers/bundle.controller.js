import { bundleRepository } from '../repositories/bundle.repository.js';
import { projectRepository } from '../repositories/project.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { HttpError } from '../utils/HttpError.js';

export const bundleController = {
  async getAll(req, res) {
    res.json(await bundleRepository.findAll({ userId: req.user.userId, levelUser: req.user.levelUser }));
  },

  async getById(req, res) {
    const bundle = await bundleRepository.findById(req.params.bundle_id);
    if (!bundle) throw new HttpError(404, 'Bundle not found');
    if (!(await bundleRepository.canView(bundle, req.user))) {
      throw new HttpError(403, 'No tienes permiso para ver este bandeo');
    }
    res.json(bundle);
  },

  async verifySerial(req, res) {
    const { serial } = req.params;
    const bundle = await bundleRepository.findBySerial(serial);
    // Respuesta uniforme: no revelar si el serial existe pero pertenece a otro
    if (!bundle || Number(bundle.userId) !== Number(req.user.userId)) {
      throw new HttpError(404, 'Serial no encontrado en tu inventario');
    }
    res.json(bundle);
  },

  async create(req, res) {
    const project = await projectRepository.findById(req.body.project_id);
    if (!project) throw new HttpError(404, 'Proyecto no encontrado');
    if (project.status !== 'active') {
      throw new HttpError(409, 'No se pueden agregar bandeos a un proyecto completado');
    }
    const bundle = await bundleRepository.create(req.body);
    res.status(201).json(bundle);
  },

  async update(req, res) {
    const bundle = await bundleRepository.update(req.params.bundle_id, req.body);
    if (!bundle) throw new HttpError(404, 'Bundle not found');
    res.json(bundle);
  },

  async assign(req, res) {
    const current = await bundleRepository.findById(req.params.bundle_id);
    if (!current) throw new HttpError(404, 'Bundle not found');
    // No tiene sentido reasignar un bandeo ya entregado a un cliente
    if (current.status !== 'available') {
      throw new HttpError(409, 'Solo se pueden asignar bandeos disponibles');
    }
    // El destino debe existir y estar activo (además del FK de la BD)
    const target = await userRepository.findById(req.body.new_user_id);
    if (!target) throw new HttpError(404, 'Usuario destino no encontrado');
    if (String(target.status).toLowerCase() !== 'active') {
      throw new HttpError(400, 'El usuario destino está inactivo');
    }
    if (target.levelUser === 'Inspector') {
      throw new HttpError(400, 'No se pueden asignar bandeos a usuarios con nivel Inspector');
    }
    // Solo Office Manager / City Manager pueden asignar bandeos ajenos;
    // cualquier otro usuario solo puede asignar los suyos
    const level = req.user.levelUser;
    if (level !== 'Office Manager' && level !== 'admin') {
      if (!(await bundleRepository.canView(current, req.user))) {
        throw new HttpError(403, 'Solo puedes asignar los bandeos de tu inventario o de tu equipo');
      }
    }
    const bundle = await bundleRepository.assign(req.params.bundle_id, req.body.new_user_id, req.user.userId);
    if (!bundle) throw new HttpError(404, 'Bundle not found');
    if (bundle.error) throw new HttpError(409, bundle.error);
    res.json(bundle);
  },

  async remove(req, res) {
    const deleted = await bundleRepository.remove(req.params.bundle_id);
    if (!deleted) throw new HttpError(404, 'Bundle not found');
    res.status(204).send();
  },

  async requestTransfer(req, res) {
    const target = await userRepository.findById(req.body.new_user_id);
    if (target?.levelUser === 'Inspector') {
      throw new HttpError(400, 'No se pueden transferir bandeos a usuarios con nivel Inspector');
    }
    const result = await bundleRepository.requestTransfer(
      req.params.bundle_id,
      req.body.new_user_id,
      req.user.userId
    );
    if (result.error) throw new HttpError(400, result.error);
    res.status(201).json({ message: 'Transferencia solicitada', ...result });
  },

  async bulkTransfer(req, res) {
    const result = { requested: 0, errors: [] };
    for (let i = 0; i < req.body.transfers.length; i += 1) {
      const row = req.body.transfers[i];
      const rowNum = i + 2; // fila en el excel (encabezado + base 1)
      const fail = (reason) => result.errors.push({ row: rowNum, serial: row.serial_number, reason });
      try {
        const target = await userRepository.findByMiId(row.mi_id);
        if (!target) { fail(`MI ID no encontrado: ${row.mi_id}`); continue; }
        if (target.levelUser === 'Inspector') { fail('No se pueden transferir bandeos a usuarios con nivel Inspector'); continue; }
        const bundle = await bundleRepository.findBySerial(row.serial_number);
        if (!bundle) { fail('Serial no encontrado'); continue; }
        const transfer = await bundleRepository.requestTransfer(bundle.bundleId, target.userId, req.user.userId);
        if (transfer.error) { fail(transfer.error); continue; }
        result.requested += 1;
      } catch (err) {
        fail(err.message);
      }
    }
    res.json(result);
  },

  async pendingTransfers(req, res) {
    res.json(await bundleRepository.findPendingTransfersFor(req.user.userId));
  },

  async outgoingTransfers(req, res) {
    res.json(await bundleRepository.findOutgoingPendingTransfers(req.user.userId));
  },

  async transferHistory(req, res) {
    res.json(await bundleRepository.findTransferHistory(req.user.userId));
  },

  async allTransferHistory(req, res) {
    if (req.user.levelUser !== 'Office Manager') {
      throw new HttpError(403, 'Solo Office Manager puede ver el histórico completo de transferencias');
    }
    res.json(await bundleRepository.findAllTransferHistory());
  },

  async cancelTransfer(req, res) {
    const result = await bundleRepository.cancelTransfer(
      req.params.transfer_history_id,
      req.user.userId
    );
    if (result.error) throw new HttpError(400, result.error);
    res.json({ message: 'Transferencia cancelada' });
  },

  async resolveTransfer(req, res) {
    const approve = req.path.endsWith('/approve');
    const result = await bundleRepository.resolveTransfer(
      req.params.transfer_history_id,
      req.user.userId,
      approve
    );
    if (result.error) throw new HttpError(400, result.error);
    res.json({ message: approve ? 'Transferencia aprobada' : 'Transferencia rechazada' });
  },

  // Asignación masiva: cada fila es independiente — los errores de una no
  // cancelan las demás; se reportan por serial en la respuesta
  async bulkAssign(req, res) {
    const { assignments } = req.body;
    const results = { assigned: 0, errors: [] };

    for (const row of assignments) {
      const label = `${row.serial_number} → ${row.mi_id}`;
      try {
        const bundle = await bundleRepository.findBySerial(row.serial_number);
        if (!bundle) {
          results.errors.push({ serial_number: row.serial_number, mi_id: row.mi_id, error: `Serial no encontrado` });
          continue;
        }
        if (bundle.status !== 'available') {
          results.errors.push({ serial_number: row.serial_number, mi_id: row.mi_id, error: `El bandeo no está disponible (ya fue entregado)` });
          continue;
        }

        const target = await userRepository.findByMiId(row.mi_id);
        if (!target) {
          results.errors.push({ serial_number: row.serial_number, mi_id: row.mi_id, error: `Usuario con MI ID no encontrado` });
          continue;
        }
        if (String(target.status).toLowerCase() !== 'active') {
          results.errors.push({ serial_number: row.serial_number, mi_id: row.mi_id, error: `El usuario destino está inactivo` });
          continue;
        }
        if (target.levelUser === 'Inspector') {
          results.errors.push({ serial_number: row.serial_number, mi_id: row.mi_id, error: `No se pueden asignar bandeos a usuarios con nivel Inspector` });
          continue;
        }

        // Misma regla que la asignación individual: no-OM solo asigna lo propio o de su equipo
        const level = req.user.levelUser;
        if (level !== 'Office Manager' && level !== 'admin') {
          if (!(await bundleRepository.canView(bundle, req.user))) {
            results.errors.push({ serial_number: row.serial_number, mi_id: row.mi_id, error: `No tienes permiso sobre este bandeo` });
            continue;
          }
        }

        const assigned = await bundleRepository.assign(bundle.bundleId, target.userId, req.user.userId);
        if (!assigned || assigned.error) {
          results.errors.push({ serial_number: row.serial_number, mi_id: row.mi_id, error: assigned?.error || 'No se pudo asignar' });
          continue;
        }
        results.assigned += 1;
      } catch (err) {
        results.errors.push({ serial_number: row.serial_number, mi_id: row.mi_id, error: `Error inesperado al asignar` });
      }
    }

    res.json(results);
  },

  async bulkCreate(req, res) {
    let bundles = req.body.bundles;
    // Un City Manager solo puede importar bandeos asignados a sí mismo:
    // se ignora cualquier user_id del payload y se fuerza el suyo
    const level = String(req.user.levelUser || '').toLowerCase();
    if (level !== 'office manager' && level !== 'admin') {
      bundles = bundles.map(b => ({ ...b, user_id: req.user.userId }));
    }
    const result = await bundleRepository.bulkCreate(bundles);
    res.status(201).json(result);
  },
};
