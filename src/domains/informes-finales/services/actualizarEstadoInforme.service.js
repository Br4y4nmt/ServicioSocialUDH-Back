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

const actualizarEstadoInforme = async ({
  trabajoId,
  nuevoEstado,
  observacion,
  usuarioId,
}) => {
  const estadosValidos = [
    'pendiente',
    'aprobado',
    'rechazado',
  ];

  if (!estadosValidos.includes(nuevoEstado)) {
    throw crearError(
      400,
      'Estado inválido'
    );
  }

  if (
    nuevoEstado === 'rechazado' &&
    (!observacion || observacion.trim() === '')
  ) {
    throw crearError(
      400,
      'Debe proporcionar una observación al rechazar el informe'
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

  if (nuevoEstado === 'rechazado') {
    await ObservacionTrabajoSocial.create({
      trabajo_id: trabajoId,
      usuario_id: usuarioId,
      tipo: 'rechazo_informe',
      observacion: observacion.trim(),
    });
  }

  trabajo.estado_informe_final = nuevoEstado;

  await trabajo.save();

  return {
    message:
      `Estado del informe actualizado a '${nuevoEstado}' correctamente`,
    trabajo,
  };
};

module.exports = {
  actualizarEstadoInforme,
};