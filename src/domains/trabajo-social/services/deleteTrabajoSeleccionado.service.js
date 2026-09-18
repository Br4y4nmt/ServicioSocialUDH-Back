const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const deleteTrabajoSeleccionado = async (id) => {
  const trabajo =
    await TrabajoSocialSeleccionado.findByPk(id);

  if (!trabajo) {
    const error = new Error(
      'No se encontró la elección del trabajo social'
    );

    error.status = 404;
    throw error;
  }

  await trabajo.destroy();

  return {
    message: 'Elección eliminada correctamente'
  };
};

module.exports = {
  deleteTrabajoSeleccionado
};