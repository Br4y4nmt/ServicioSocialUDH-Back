const Trabajo = require('../../../../models/TrabajoSocialSeleccionado');
const { verificarSupervisor } = require('../../plan/services/permisosPlan');

async function responderCartaTermino({ trabajoId, usuarioId, solicitudTermino }) {
  if (solicitudTermino !== 'rechazada') {
    throw Object.assign(new Error('Respuesta de término inválida.'), { status: 400 });
  }
  return Trabajo.sequelize.transaction(async transaction => {
    const trabajo = await Trabajo.findByPk(trabajoId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!trabajo) throw Object.assign(new Error('Trabajo social no encontrado.'), { status: 404 });
    await verificarSupervisor(trabajo, 'docente supervisor', usuarioId, transaction);
    if (trabajo.solicitud_termino !== 'solicitada') {
      throw Object.assign(new Error('No hay una solicitud activa.'), { status: 409 });
    }
    await trabajo.update({ solicitud_termino: solicitudTermino }, { transaction });
    return { message: 'Solicitud de carta de término rechazada correctamente.', estado: solicitudTermino };
  });
}

module.exports = { responderCartaTermino };
