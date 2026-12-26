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
          attributes: ['nombre_estudiante', 'codigo'],
        },
        {
          model: ProgramasAcademicos,
          attributes: ['nombre_programa'],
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
      docente_id: plain.docente_id,
      codigo: plain.Estudiante?.codigo,
      programa_academico_id:
        plain.programa_academico_id,
      nombre_estudiante:
        plain.Estudiante?.nombre_estudiante ||
        '—',
      asesor:
        plain.Docente?.nombre_docente ||
        'Sin asignar',
      programa_academico:
        plain.ProgramasAcademico?.nombre_programa || '—',
    };
  });

  const docentes = await Docentes.findAll({
    attributes: ['id_docente', 'nombre_docente', 'programa_academico_id'],
    where: { programa_academico_id: [...new Set(data.map(t => t.programa_academico_id))] },
    order: [['nombre_docente', 'ASC']],
  });

  return {
    docentes,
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