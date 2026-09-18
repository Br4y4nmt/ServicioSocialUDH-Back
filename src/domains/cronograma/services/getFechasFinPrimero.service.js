const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const CronogramaActividades = require(
  '../../../../models/CronogramaActividad'
);

const crearError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const getFechasFinPrimero = async ({
  usuarioId,
}) => {
  const trabajo =
    await TrabajoSocialSeleccionado.findOne({
      where: {
        usuario_id: usuarioId,
      },
      attributes: ['id'],
    });

  if (!trabajo) {
    throw crearError(
      404,
      'No se encontró un trabajo social para este estudiante.'
    );
  }

  const cronogramas =
    await CronogramaActividades.findAll({
      where: {
        trabajo_social_id: trabajo.id,
      },
      attributes: [
        'id',
        'actividad',
        'fecha_fin_primero',
      ],
      order: [['fecha_fin_primero', 'ASC']],
    });

  if (cronogramas.length === 0) {
    throw crearError(
      404,
      'No se encontraron cronogramas para este trabajo social.'
    );
  }

  return {
    message: 'Fechas obtenidas correctamente',
    total: cronogramas.length,
    cronogramas,
  };
};

module.exports = {
  getFechasFinPrimero,
};