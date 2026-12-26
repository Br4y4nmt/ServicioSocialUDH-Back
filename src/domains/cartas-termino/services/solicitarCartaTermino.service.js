const Trabajo = require('../../../../models/TrabajoSocialSeleccionado');
const Actividad = require('../../../../models/CronogramaActividad');

const fallo = (status, message) => Object.assign(new Error(message), { status });

async function solicitarCartaTermino(trabajoId, usuarioId) {
  return Trabajo.sequelize.transaction(async transaction => {
    const opciones = { transaction, lock: transaction.LOCK.UPDATE };
    const trabajo = await Trabajo.findByPk(trabajoId, opciones);
    if (!trabajo) throw fallo(404, 'Trabajo social no encontrado.');
    if (!usuarioId || Number(trabajo.usuario_id) !== Number(usuarioId)) {
      throw fallo(403, 'Solo el responsable puede solicitar la carta de término.');
    }
    if (trabajo.solicitud_termino === 'solicitada') {
      return { message: 'La solicitud ya está registrada.', estado: 'solicitada', repetida: true };
    }
    if (trabajo.solicitud_termino !== 'no_solicitada' || trabajo.carta_termino_pdf) {
      throw fallo(409, 'El estado actual no permite otra solicitud. Actualiza la página.');
    }
    if (trabajo.estado_plan_labor_social !== 'aceptado' || trabajo.conformidad_plan_social !== 'aceptado') {
      throw fallo(409, 'La solicitud y el plan social deben estar aprobados.');
    }
    const actividades = await Actividad.findAll({
      ...opciones, where: { trabajo_social_id: trabajo.id }, attributes: ['estado'],
    });
    if (!actividades.length || actividades.some(a => a.estado !== 'aprobado')) {
      throw fallo(409, 'Todas las actividades deben estar aprobadas para solicitar la carta.');
    }
    await trabajo.update({ solicitud_termino: 'solicitada', ultimo_avance: new Date() }, { transaction });
    return { message: 'Carta de término solicitada correctamente.', estado: 'solicitada' };
  });
}

module.exports = { solicitarCartaTermino };
