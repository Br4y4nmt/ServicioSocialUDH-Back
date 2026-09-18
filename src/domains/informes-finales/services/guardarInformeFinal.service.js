const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const crearError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const guardarInformeFinal = async ({
  trabajoId,
  archivo,
}) => {
  if (!trabajoId || !archivo) {
    throw crearError(
      400,
      'Faltan datos obligatorios'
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
    !trabajo.carta_termino_pdf ||
    trabajo.solicitud_termino !== 'aprobada'
  ) {
    throw crearError(
      400,
      'No puedes subir el informe final. Se requiere carta de término y solicitud aprobada.'
    );
  }

  await trabajo.update({
    informe_final_pdf: archivo.filename,
    estado_informe_final: 'pendiente',
  });

  return {
    message:
      'Informe final guardado correctamente',
    archivo: archivo.filename,
  };
};

module.exports = {
  guardarInformeFinal,
};