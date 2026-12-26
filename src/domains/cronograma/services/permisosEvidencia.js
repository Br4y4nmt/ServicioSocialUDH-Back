const { plazosVigentes } = require('./plazosVigentes');
const Trabajo = require('../../../../models/TrabajoSocialSeleccionado');
const Actividad = require('../../../../models/CronogramaActividad');
const Programa = require('../../../../models/ProgramasAcademicos');
const { verificarLectura, verificarSupervisor } = require('../../plan/services/permisosPlan');
const { buscarMembresia } = require('../../integrantes/services/miGrupo.service');

const fallo = (statusCode, message) => Object.assign(new Error(message), { statusCode });
const denegar = () => fallo(403, 'No tienes permiso para esta actividad.');
function identificar(valor) {
  if (!/^[1-9]\d*$/.test(String(valor)) || !Number.isSafeInteger(Number(valor))) {
    throw fallo(400, 'Identificador inválido.');
  }
  return Number(valor);
}

async function permitir(trabajo, actor, accion, transaction) {
  if (!actor?.id || !trabajo || !['leer', 'entregar', 'revisar', 'autorizar'].includes(accion)) throw denegar();
  if (accion === 'autorizar' && actor.rol !== 'gestor-udh') throw denegar();
  if (accion === 'entregar') {
    if (actor.rol !== 'alumno' || Number(actor.id) !== Number(trabajo.usuario_id) ||
        await buscarMembresia(actor.id, transaction)) throw denegar();
  } else if (actor.rol === 'programa-academico') {
    const programa = await Programa.findOne({
      where: { id_programa: trabajo.programa_academico_id, usuario_id: actor.id },
      attributes: ['id_programa'], transaction,
    });
    if (!programa) throw denegar();
  } else {
    try {
      if (accion === 'leer') await verificarLectura(trabajo, actor);
      else await verificarSupervisor(trabajo, actor.rol, actor.id, transaction);
    } catch (error) {
      if (error.status === 403) throw denegar();
      throw error;
    }
  }
  if (accion !== 'leer') {
    if (trabajo.estado_plan_labor_social !== 'aceptado' || trabajo.conformidad_plan_social !== 'aceptado') {
      throw fallo(403, 'La solicitud y el plan deben estar aprobados.');
    }
    if (['solicitada', 'aprobada'].includes(trabajo.solicitud_termino)) {
      throw fallo(403, 'No puedes modificar evidencias con la carta de término solicitada o aprobada.');
    }
  }
}

async function consultarTrabajo(id, actor) {
  const trabajo = await Trabajo.findByPk(identificar(id));
  if (!trabajo) throw fallo(404, 'Trabajo no encontrado.');
  await permitir(trabajo, actor, 'leer');
  return trabajo;
}

async function modificar(id, actor, accion, ejecutar) {
  const actividadId = identificar(id);
  const ref = await Actividad.findByPk(actividadId, { attributes: ['trabajo_social_id'] });
  if (!ref) throw fallo(404, 'Actividad no encontrada.');
  // Mismo orden de bloqueo que la presentación y la edición del cronograma.
  return Trabajo.sequelize.transaction(async transaction => {
    const opciones = { transaction, lock: transaction.LOCK.UPDATE };
    const trabajo = await Trabajo.findByPk(ref.trabajo_social_id, opciones);
    await permitir(trabajo, actor, accion, transaction);
    const fila = await Actividad.findOne({
      where: { id: actividadId, trabajo_social_id: trabajo.id }, ...opciones,
    });
    if (!fila) throw fallo(409, 'El cronograma cambió. Actualiza la vista.');
    if (accion === 'revisar' && (!fila.evidencia || fila.estado !== 'pendiente')) {
      throw fallo(409, 'Solo puedes revisar una evidencia enviada y pendiente de revisión.');
    }
    const [vigente] = accion === 'entregar' ? await plazosVigentes([fila], transaction) : [];
    const resultado = await ejecutar(fila, vigente);
    await fila.save({ transaction });
    if (accion === 'entregar') await trabajo.update({ ultimo_avance: new Date() }, { transaction });
    return resultado;
  });
}

module.exports = { modificar, permitir, consultarTrabajo, fallo, identificar };
