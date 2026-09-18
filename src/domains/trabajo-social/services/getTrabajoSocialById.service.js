const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const Estudiantes = require(
  '../../../../models/Estudiantes'
);

const ProgramasAcademicos = require(
  '../../../../models/ProgramasAcademicos'
);

const LaboresSociales = require(
  '../../../../models/LaboresSociales'
);

const getTrabajoSocialById = async (id) => {
  const trabajo =
    await TrabajoSocialSeleccionado.findByPk(
      id,
      {
        include: [
          {
            model: Estudiantes,
            attributes: ['nombre_estudiante'],
          },
          {
            model: ProgramasAcademicos,
            attributes: ['nombre_programa'],
          },
          {
            model: LaboresSociales,
            attributes: ['nombre_labores'],
          },
        ],
      }
    );

  if (!trabajo) {
    const error = new Error(
      'Trabajo no encontrado'
    );

    error.status = 404;
    throw error;
  }

  return trabajo;
};

module.exports = {
  getTrabajoSocialById,
};