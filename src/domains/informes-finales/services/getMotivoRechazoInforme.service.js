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

const getMotivoRechazoInforme = async (
  trabajoId
) => {
  const trabajo =
    await TrabajoSocialSeleccionado.findByPk(
      trabajoId
    );

  if (!trabajo) {
    throw crearError(
      404,
      'Trabajo social no encontrado.'
    );
  }

  if (
    trabajo.estado_informe_final !==
    'rechazado'
  ) {
    throw crearError(
      400,
      'Este informe no se encuentra rechazado, no hay motivo que mostrar.'
    );
  }

  const observacion =
    await ObservacionTrabajoSocial.findOne({
      where: {
        trabajo_id: trabajoId,
        tipo: 'rechazo_informe',
      },
      order: [['createdAt', 'DESC'], ['id', 'DESC']],
    });

  if (!observacion) {
    throw crearError(
      404,
      'No se encontró un motivo de rechazo registrado.'
    );
  }

  return {
    motivo: observacion.observacion,
    fecha: observacion.createdAt,
  };
};

module.exports = {
  getMotivoRechazoInforme,
};