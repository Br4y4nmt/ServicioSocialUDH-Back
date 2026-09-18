const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const crearError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const solicitarCartaTermino = async (trabajoId) => {
  const trabajo =
    await TrabajoSocialSeleccionado.findByPk(
      trabajoId
    );

  if (!trabajo) {
    throw crearError(
      404,
      'Trabajo no encontrado'
    );
  }

  if (
    trabajo.conformidad_plan_social !==
    'aceptado'
  ) {
    throw crearError(
      400,
      'No puedes solicitar la carta de término. El plan social debe estar aprobado.'
    );
  }

  if (
    trabajo.solicitud_termino !==
    'no_solicitada'
  ) {
    throw crearError(
      400,
      'La solicitud ya fue enviada o está en revisión'
    );
  }

  trabajo.solicitud_termino =
    'solicitada';

  await trabajo.save();

  return {
    message:
      'Carta de término solicitada correctamente',
    estado: trabajo.solicitud_termino,
  };
};

module.exports = {
  solicitarCartaTermino,
};