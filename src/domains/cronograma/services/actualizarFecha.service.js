const CronogramaActividades = require(
  '../../../../models/CronogramaActividad'
);

const crearError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const actualizarFecha = async ({
  id,
  fechaFinPrimero,
  resultados,
}) => {
  if (!fechaFinPrimero) {
    throw crearError(
      400,
      'La fecha_fin_primero es obligatoria.'
    );
  }

  const cronograma =
    await CronogramaActividades.findByPk(id);

  if (!cronograma) {
    throw crearError(
      404,
      'No se encontró el cronograma con el ID especificado.'
    );
  }

  cronograma.fecha_fin_primero =
    fechaFinPrimero;

  if (resultados) {
    cronograma.resultados = resultados;
  }

  await cronograma.save();

  return {
    message: 'Fecha actualizada correctamente',
    cronograma,
  };
};

module.exports = {
  actualizarFecha,
};