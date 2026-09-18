const { Op } = require('sequelize');

const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const ProgramasAcademicos = require(
  '../../../../models/ProgramasAcademicos'
);

const LaboresSociales = require(
  '../../../../models/LaboresSociales'
);

const Estudiantes = require(
  '../../../../models/Estudiantes'
);

const Facultades = require(
  '../../../../models/Facultades'
);

const getTrabajosSociales = async ({
  docenteId,
  estado,
}) => {
  const where = {
    docente_id: docenteId,
  };

  if (estado === 'activos') {
    where.conformidad_plan_social = {
      [Op.in]: ['pendiente', 'aceptado'],
    };
  }

  const trabajosSociales =
    await TrabajoSocialSeleccionado.findAll({
      where,
      include: [
        {
          model: ProgramasAcademicos,
          attributes: ['nombre_programa'],
        },
        {
          model: LaboresSociales,
          attributes: [
            'id_labores',
            'nombre_labores',
          ],
        },
        {
          model: Estudiantes,
          attributes: ['nombre_estudiante'],
        },
        {
          model: Facultades,
          as: 'Facultad',
          attributes: ['nombre_facultad'],
        },
      ],
      attributes: [
        'id',
        'usuario_id',
        'programa_academico_id',
        'estado_plan_labor_social',
        'labor_social_id',
        'archivo_plan_social',
        'conformidad_plan_social',
        'tipo_servicio_social',
        'solicitud_termino',
        'estado_informe_final',
      ],
      order: [['createdAt', 'DESC']],
    });

  return trabajosSociales;
};

module.exports = {
  getTrabajosSociales,
};