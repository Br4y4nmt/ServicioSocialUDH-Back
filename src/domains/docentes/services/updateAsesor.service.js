const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const Docentes = require(
  '../../../../models/Docentes'
);

const crearError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const updateAsesor = async ({
  trabajoId,
  nuevoDocenteId,
}) => {
  if (!nuevoDocenteId) {
    throw crearError(
      400,
      'Debe proporcionar el ID del nuevo asesor (nuevo_docente_id).'
    );
  }

  const trabajo =
    await TrabajoSocialSeleccionado.findByPk(
      trabajoId
    );

  if (!trabajo) {
    throw crearError(
      404,
      'No se encontró el trabajo social especificado.'
    );
  }

  const docenteExiste =
    await Docentes.findByPk(nuevoDocenteId);

  if (!docenteExiste) {
    throw crearError(
      404,
      'El docente seleccionado no existe.'
    );
  }

  trabajo.docente_id = nuevoDocenteId;

  await trabajo.save();

  return {
    message: 'Asesor actualizado correctamente.',
    data: {
      id_trabajo: trabajo.id,
      nuevo_docente_id: nuevoDocenteId,
      nombre_docente:
        docenteExiste.nombre_docente,
    },
  };
};

module.exports = {
  updateAsesor,
};