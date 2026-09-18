const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const crearError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const responderCartaTermino = async ({
  trabajoId,
  solicitudTermino,
}) => {
  const valoresPermitidos = [
    'aprobada',
    'rechazada',
  ];

  if (
    !valoresPermitidos.includes(
      solicitudTermino
    )
  ) {
    throw crearError(
      400,
      'Valor inválido para solicitud_termino'
    );
  }

  const trabajo =
    await TrabajoSocialSeleccionado.findByPk(
      trabajoId
    );

  if (!trabajo) {
    throw crearError(
      404,
      'Trabajo social no encontrado'
    );
  }

  if (
    trabajo.solicitud_termino !==
    'solicitada'
  ) {
    throw crearError(
      400,
      'Aún no hay solicitud activa para responder'
    );
  }

  await trabajo.update({
    solicitud_termino: solicitudTermino,
  });

  return {
    message:
      `Solicitud de carta de término ${solicitudTermino} correctamente.`,
    estado: trabajo.solicitud_termino,
  };
};

module.exports = {
  responderCartaTermino,
};