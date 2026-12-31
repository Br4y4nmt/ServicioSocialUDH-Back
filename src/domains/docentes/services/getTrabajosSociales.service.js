const { incluirEstudiante, datosIntegrante } = require('../../integrantes/services/datosIntegrantes');
const Foto = require('../../../../models/EvidenciaActividad');
const { Op } = require('sequelize');
const Observacion = require('../../../../models/ObservacionTrabajoSocial');
const Docentes = require('../../../../models/Docentes');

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
  usuarioDocente,
  incluirEvidencias = false,
  estado,
}) => {
  const where = {
    docente_id: docenteId,
  };

  const planes = estado === 'activos';
  if (planes) where.estado_plan_labor_social = 'aceptado';

  const trabajosSociales =
    await TrabajoSocialSeleccionado.findAll({
      where,
      include: [
        // Consultas separadas para que cada entrega grupal aparezca una sola vez.
        ...(incluirEvidencias && usuarioDocente ? [
          {
            association: 'cronograma', separate: true,
            attributes: ['id', 'trabajo_social_id', 'actividad', 'fecha_fin', 'estado', 'fecha_observacion'],
            where: {
              id: Foto.filtroActividad(true),
              estado: { [Op.in]: ['pendiente', 'observado', 'aprobado'] },
            },
          },
          {
            association: 'integrantes', separate: true,
            attributes: ['trabajo_social_id', 'estudiante_id'],
            include: [incluirEstudiante()],
          },
        ] : []),
        ...(usuarioDocente !== undefined ? [{
          model: Docentes, attributes: [], required: true, where: { id_usuario: usuarioDocente }
        }] : []),
        {
          model: ProgramasAcademicos,
          attributes: ['nombre_programa'],
        },
        {
          model: LaboresSociales,
          include: [{ association: 'vinculosPrograma', attributes: ['programa_academico_id'] }],
          attributes: [
            'id_labores', 'tipo_pertinencia',
            'nombre_labores',
          ],
        },
        {
          model: Estudiantes,
          attributes: ['nombre_estudiante', 'codigo'],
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

  const presentar = trabajo => {
    const datos = trabajo.get({ plain: true });
    if (trabajo.integrantes) datos.integrantes = trabajo.integrantes.map(datosIntegrante);
    return datos;
  };
  if (!planes && estado !== 'solicitudes') return trabajosSociales.map(presentar);

  const ids = trabajosSociales.filter(t => planes
    ? t.conformidad_plan_social === 'rechazado' || t.conformidad_plan_social == null
    : t.estado_plan_labor_social === 'rechazado').map(t => t.id);
  const notas = ids.length ? await Observacion.findAll({
    where: { trabajo_id: ids, tipo: planes ? 'conformidad' : 'cambio_estado' },
    attributes: ['trabajo_id', 'observacion'],
    order: [['createdAt', 'DESC'], ['id', 'DESC']], raw: true
  }) : [];
  const ultimas = new Map();
  for (const nota of notas) {
    if (!ultimas.has(nota.trabajo_id)) ultimas.set(nota.trabajo_id, nota.observacion);
  }

  // Al empezar la corrección se limpia la conformidad, pero se conserva la observación.
  return trabajosSociales
    .filter(t => !planes || t.conformidad_plan_social != null || ultimas.has(t.id))
    .map(t => ({ ...presentar(t), motivo_revision: ultimas.get(t.id) || null }));
};

module.exports = {
  getTrabajosSociales,
};
