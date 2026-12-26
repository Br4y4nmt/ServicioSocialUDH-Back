const sequelize = require('../../../../config/database');
const Trabajo = require('../../../../models/TrabajoSocialSeleccionado');
const Docentes = require('../../../../models/Docentes');
const Observacion = require('../../../../models/ObservacionTrabajoSocial');

const error = (status, message) => Object.assign(new Error(message), { status });

async function declinarTrabajoSocial({ trabajoId, observacion, nuevoEstado, usuarioId, rol }) {
  const motivo = typeof observacion === 'string' ? observacion.trim() : '';
  if (!trabajoId || nuevoEstado !== 'rechazado' || !motivo) {
    throw error(400, 'Indica el trabajo y el motivo del rechazo.');
  }
  if (!usuarioId) throw error(403, 'No se pudo identificar al usuario.');

  return sequelize.transaction(async transaction => {
    const trabajo = await Trabajo.findByPk(trabajoId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!trabajo) throw error(404, 'Trabajo social no encontrado.');
    if (rol !== 'gestor-udh' && !await Docentes.findOne({
      where: { id_docente: trabajo.docente_id, id_usuario: usuarioId }, transaction
    })) {
      throw error(403, 'Solo el supervisor asignado puede rechazar esta solicitud.');
    }
    if (!['pendiente', 'aceptado'].includes(trabajo.estado_plan_labor_social)) {
      throw error(409, 'La solicitud ya fue rechazada.');
    }
    if (trabajo.conformidad_plan_social != null) {
      throw error(409, 'Ya existe un plan en revisión. Usa el proceso de conformidad del plan.');
    }

    // El estado del trabajo determina la vigencia de todos sus integrantes.
    await trabajo.update({ estado_plan_labor_social: 'rechazado' }, { transaction });
    await Observacion.create({
      trabajo_id: trabajo.id, usuario_id: usuarioId, tipo: 'cambio_estado', observacion: motivo
    }, { transaction });
    return { message: 'Solicitud rechazada y motivo registrado.', data: trabajo };
  });
}

module.exports = { declinarTrabajoSocial };
