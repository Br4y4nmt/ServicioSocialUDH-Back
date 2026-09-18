const fs = require('fs');
const path = require('path');

const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const IntegranteGrupo = require(
  '../../../../models/IntegranteGrupo'
);

const ObservacionTrabajoSocial = require(
  '../../../../models/ObservacionTrabajoSocial'
);

const updateTrabajoSocial = async ({
  id,
  estadoPlanLaborSocial,
  conformidadPlanSocial,
  observacion,
  usuarioId
}) => {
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

  const camposActualizar = {};

  if (estadoPlanLaborSocial) {
    camposActualizar.estado_plan_labor_social =
      estadoPlanLaborSocial;
  }

  if (conformidadPlanSocial) {
    camposActualizar.conformidad_plan_social =
      conformidadPlanSocial;
  }

  const debeEliminarIntegrantes =
    trabajoSocial.tipo_servicio_social ===
      'grupal' &&
    estadoPlanLaborSocial ===
      'rechazado';

  if (debeEliminarIntegrantes) {
    await IntegranteGrupo.destroy({
      where: {
        trabajo_social_id:
          trabajoSocial.id
      }
    });
  }

  if (
    conformidadPlanSocial ===
      'rechazado' &&
    trabajoSocial.archivo_plan_social
  ) {
    const rutaArchivo = path.join(
      __dirname,
      '..',
      '..',
      '..',
      '..',
      'uploads',
      'planes_labor_social',
      trabajoSocial.archivo_plan_social
    );

    try {
      if (fs.existsSync(rutaArchivo)) {
        await fs.promises.unlink(
          rutaArchivo
        );
      }

      camposActualizar.archivo_plan_social =
        null;
    } catch (error) {
      console.error(
        '⚠️ Error al eliminar archivo del plan social:',
        error
      );
    }
  }

  await trabajoSocial.update(
    camposActualizar
  );

  if (
    observacion &&
    String(observacion).trim()
  ) {
    await ObservacionTrabajoSocial.create({
      trabajo_id:
        trabajoSocial.id,
      usuario_id:
        usuarioId,
      tipo:
        'conformidad',
      observacion:
        String(observacion).trim()
    });
  }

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