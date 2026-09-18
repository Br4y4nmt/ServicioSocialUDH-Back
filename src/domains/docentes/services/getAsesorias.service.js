const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const Estudiantes = require(
  '../../../../models/Estudiantes'
);

const ProgramasAcademicos = require(
  '../../../../models/ProgramasAcademicos'
);

const Docentes = require(
  '../../../../models/Docentes'
);

const getAsesorias = async () => {
  const trabajos =
    await TrabajoSocialSeleccionado.findAll({
      where: {
        estado_plan_labor_social: 'aceptado',
      },
      include: [
        {
          model: Estudiantes,
          attributes: [
            'nombre_estudiante',
            'programa_academico_id',
          ],
          include: [
            {
              model: ProgramasAcademicos,
              as: 'programa',
              attributes: [
                'id_programa',
                'nombre_programa',
              ],
            },
          ],
        },
        {
          model: Docentes,
          attributes: ['nombre_docente'],
        },
      ],
      attributes: [
        'id',
        'programa_academico_id',
        'docente_id',
        'usuario_id',
      ],
      order: [['id', 'ASC']],
    });

  const data = trabajos.map((trabajo) => {
    const plain = trabajo.get({
      plain: true,
    });

    return {
      id: plain.id,
      programa_academico_id:
        plain.programa_academico_id,
      nombre_estudiante:
        plain.Estudiante?.nombre_estudiante ||
        '—',
      asesor:
        plain.Docente?.nombre_docente ||
        'Sin asignar',
      programa_academico:
        plain.Estudiante?.programa
          ?.nombre_programa || '—',
    };
  });

  return {
    message:
      data.length > 0
        ? 'Listado de trabajos sociales aceptados obtenido correctamente'
        : 'No se encontraron trabajos sociales aceptados.',
    total: data.length,
    data,
  };
};

module.exports = {
  getAsesorias,
};