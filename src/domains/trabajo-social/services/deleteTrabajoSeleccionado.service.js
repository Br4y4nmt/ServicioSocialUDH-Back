const sequelize = require('../../../../config/database');
const Trabajo = require('../../../../models/TrabajoSocialSeleccionado');
const Observacion = require('../../../../models/ObservacionTrabajoSocial');
const { TIPO_ARCHIVO, estaArchivada } = require('./vigencia');

// Conserva la ruta anterior para clientes que aún usan "Seleccionar nuevo supervisor".
async function deleteTrabajoSeleccionado(id, usuarioId) {
  return sequelize.transaction(async transaction => {
    const trabajo = await Trabajo.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!trabajo || !usuarioId || trabajo.usuario_id !== Number(usuarioId)) {
      throw Object.assign(new Error('No se encontró tu solicitud.'), { status: 404 });
    }
    if (trabajo.estado_plan_labor_social !== 'rechazado') {
      throw Object.assign(new Error('Solo puedes archivar solicitudes rechazadas.'), { status: 409 });
    }
    if (!await estaArchivada(trabajo.id, transaction)) {
      await Observacion.create({
        trabajo_id: trabajo.id, usuario_id: usuarioId, tipo: TIPO_ARCHIVO,
        observacion: 'El responsable decidió seleccionar un nuevo supervisor.'
      }, { transaction });
    }
    return { message: 'Solicitud archivada. Puedes seleccionar un nuevo supervisor.' };
  });
}

module.exports = { deleteTrabajoSeleccionado };
