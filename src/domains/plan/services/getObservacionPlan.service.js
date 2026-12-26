const { verificarLectura } = require('./permisosPlan');
const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const ObservacionTrabajoSocial = require(
  '../../../../models/ObservacionTrabajoSocial'
);

const crearError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const getObservacionPlan = async ({
  trabajoId,
  contexto,
  user,
}) => {
  if (!['rechazo', 'conformidad'].includes(contexto)) {
    throw crearError(
      400,
      'Contexto de observación inválido.'
    );
  }

  const trabajo = await TrabajoSocialSeleccionado.findByPk(trabajoId);
  if (!trabajo) throw crearError(404, 'Trabajo social no encontrado.');
  await verificarLectura(trabajo, user);
  let tipo;
  if (contexto === 'rechazo') {
    if (
      trabajo.estado_plan_labor_social !==
      'rechazado'
    ) {
      throw crearError(
        400,
        'Este trabajo no se encuentra rechazado, no hay motivo que mostrar.'
      );
    }

    tipo = 'cambio_estado';
  } else {
    tipo = 'conformidad';
  }

  const observacion =
    await ObservacionTrabajoSocial.findOne({
      where: {
        trabajo_id: trabajoId,
        tipo,
      },
      order: [['createdAt', 'DESC'], ['id', 'DESC']],
    });

  if (!observacion) {
    const mensaje =
      contexto === 'rechazo'
        ? 'No se encontró un motivo de rechazo registrado.'
        : 'No se encontró observación de conformidad registrada.';

    throw crearError(404, mensaje);
  }

  if (contexto === 'rechazo') {
    return {
      motivo: observacion.observacion,
      fecha: observacion.createdAt,
    };
  }

  return {
    observacion: observacion.observacion,
    fecha: observacion.createdAt,
  };
};

module.exports = {
  getObservacionPlan,
};