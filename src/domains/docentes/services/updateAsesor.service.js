const Trabajo = require('../../../../models/TrabajoSocialSeleccionado');
const Docentes = require('../../../../models/Docentes');
const Procedimiento = require('../../../../models/ProcedimientoSSU');

function fallar(status, message) {
  throw Object.assign(new Error(message), { status });
}

function idValido(id) {
  return ['number', 'string'].includes(typeof id) && /^[1-9]\d*$/.test(String(id)) && Number.isSafeInteger(Number(id));
}

async function updateAsesor({ trabajoId, nuevoDocenteId, anteriorId, gestorId, motivo, autorizacion }) {
  if (!idValido(gestorId)) fallar(403, 'No se pudo identificar al gestor.');
  if (![trabajoId, nuevoDocenteId, anteriorId].every(idValido)) {
    fallar(400, 'Verifica el trabajo y los docentes seleccionados.');
  }
  if (typeof motivo !== 'string' || !motivo.trim() || motivo.trim().length > 1000 ||
      typeof autorizacion !== 'string' || !autorizacion.trim() || autorizacion.trim().length > 255) {
    fallar(400, 'Ingresa el motivo y la referencia de la comunicación del Programa Académico.');
  }

  return Trabajo.sequelize.transaction(async transaction => {
    const opciones = { transaction, lock: transaction.LOCK.UPDATE };
    const trabajo = await Trabajo.findByPk(trabajoId, opciones);
    if (!trabajo) fallar(404, 'No se encontró el trabajo social vigente.');
    if (trabajo.estado_plan_labor_social !== 'aceptado') fallar(409, 'El trabajo debe estar aceptado.');
    if (trabajo.docente_id !== Number(anteriorId)) {
      fallar(409, 'El supervisor cambió. Actualiza el listado antes de continuar.');
    }
    if (trabajo.docente_id === Number(nuevoDocenteId)) fallar(400, 'Selecciona un supervisor diferente.');

    const docentes = await Docentes.findAll({
      ...opciones, where: { id_docente: [trabajo.docente_id, Number(nuevoDocenteId)] },
      attributes: ['id_docente', 'nombre_docente', 'programa_academico_id'],
      order: [['id_docente', 'ASC']],
    });
    const anterior = docentes.find(d => d.id_docente === trabajo.docente_id);
    const nuevo = docentes.find(d => d.id_docente === Number(nuevoDocenteId));
    if (!anterior || !nuevo) fallar(404, 'No se encontró uno de los docentes.');
    if (!trabajo.programa_academico_id || nuevo.programa_academico_id !== trabajo.programa_academico_id) {
      fallar(400, 'El nuevo supervisor debe pertenecer al programa académico del trabajo.');
    }

    await trabajo.update({ docente_id: nuevo.id_docente }, { transaction });
    await Procedimiento.create({
      tipo: 'cambio_docente_supervisor', trabajo_social_id: trabajo.id, gestor_id: gestorId,
      motivo: motivo.trim(), autorizacion: autorizacion.trim(),
      detalle: {
        programa_academico_id: trabajo.programa_academico_id,
        docente_anterior_id: anterior.id_docente, docente_anterior: anterior.nombre_docente,
        nuevo_docente_id: nuevo.id_docente, nuevo_docente: nuevo.nombre_docente,
      },
    }, { transaction });
    return {
      message: 'Docente supervisor actualizado correctamente.',
      data: { id_trabajo: trabajo.id, nuevo_docente_id: nuevo.id_docente, nombre_docente: nuevo.nombre_docente },
    };
  });
}

module.exports = { updateAsesor };
