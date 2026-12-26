const { verificarSupervisor, validarTransicion } = require('../../plan/services/permisosPlan');
const { archivar } = require('../../plan/services/planObservado');

const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const { declinarTrabajoSocial } = require('./declinarTrabajoSocial.service');

const ObservacionTrabajoSocial = require(
  '../../../../models/ObservacionTrabajoSocial'
);

const updateTrabajoSocial = async ({
  id,
  estadoPlanLaborSocial,
  conformidadPlanSocial,
  observacion,
  usuarioId,
  rol
}) => {
  if (estadoPlanLaborSocial === 'rechazado') {
    if (conformidadPlanSocial) {
      throw Object.assign(new Error('La solicitud y la conformidad se revisan por separado.'), { status: 400 });
    }
    return declinarTrabajoSocial({ trabajoId: id, observacion, nuevoEstado: estadoPlanLaborSocial, usuarioId, rol });
  }
  if (estadoPlanLaborSocial === 'aceptado') {
    throw Object.assign(new Error('Usa la aceptación de la designación para generar las cartas.'), { status: 409 });
  }
  const estadosValidos = [
    'pendiente',
    'aceptado',
    'rechazado'
  ];

  if (
    !estadoPlanLaborSocial &&
    !conformidadPlanSocial &&
    !observacion
  ) {
    const error = new Error(
      'Debe proporcionar al menos un campo para actualizar.'
    );

    error.status = 400;
    throw error;
  }

  if (
    estadoPlanLaborSocial &&
    !estadosValidos.includes(
      estadoPlanLaborSocial
    )
  ) {
    const error = new Error(
      'Estado de plan inválido.'
    );

    error.status = 400;
    throw error;
  }

  if (
    conformidadPlanSocial &&
    !estadosValidos.includes(
      conformidadPlanSocial
    )
  ) {
    const error = new Error(
      'Estado de conformidad inválido.'
    );

    error.status = 400;
    throw error;
  }

  const trabajoSocial =
    await TrabajoSocialSeleccionado.findOne({
      where: {
        id
      }
    });

  if (!trabajoSocial) {
    const error = new Error(
      'Trabajo social no encontrado.'
    );

    error.status = 404;
    throw error;
  }

  if (trabajoSocial.estado_plan_labor_social === 'rechazado') {
    throw Object.assign(new Error('Una solicitud rechazada es histórica. Registra una nueva solicitud.'), { status: 409 });
  }
  const camposActualizar = {};

  if (estadoPlanLaborSocial) {
    camposActualizar.estado_plan_labor_social =
      estadoPlanLaborSocial;
  }

  if (conformidadPlanSocial) {
    camposActualizar.conformidad_plan_social =
      conformidadPlanSocial;
  }

  const observar = conformidadPlanSocial === 'rechazado';
  const motivo = String(observacion || '').trim();
  if (observar && !motivo) {
    throw Object.assign(new Error('Escribe la observación para que el estudiante pueda corregir el plan.'), { status: 400 });
  }

  await TrabajoSocialSeleccionado.sequelize.transaction(async transaction => {
    await trabajoSocial.reload({ transaction, lock: transaction.LOCK.UPDATE });
    await verificarSupervisor(trabajoSocial, rol, usuarioId, transaction);
    if (conformidadPlanSocial) validarTransicion(trabajoSocial, conformidadPlanSocial);
    if (trabajoSocial.estado_plan_labor_social === 'rechazado' ||
        (estadoPlanLaborSocial && (conformidadPlanSocial || trabajoSocial.conformidad_plan_social))) {
      throw Object.assign(new Error('El estado cambió. Actualiza la lista.'), { status: 409 });
    }
    if (motivo) {
      const nota = await ObservacionTrabajoSocial.create({
        trabajo_id: trabajoSocial.id, usuario_id: usuarioId, tipo: 'conformidad', observacion: motivo,
      }, { transaction });
      if (observar) {
        await archivar(trabajoSocial, nota, transaction);
        camposActualizar.archivo_plan_social = null;
      }
    }
    await trabajoSocial.update(camposActualizar, { transaction });
  });

  return {
    message:
      'Trabajo social actualizado correctamente.',
    data:
      trabajoSocial
  };
};

module.exports = {
  updateTrabajoSocial
};