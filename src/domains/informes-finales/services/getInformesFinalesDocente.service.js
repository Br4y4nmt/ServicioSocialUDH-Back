const Observacion = require('../../../../models/ObservacionTrabajoSocial');
const { Op } = require('sequelize');

const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const Docentes = require(
  '../../../../models/Docentes'
);

const Estudiantes = require(
  '../../../../models/Estudiantes'
);

const ProgramasAcademicos = require(
  '../../../../models/ProgramasAcademicos'
);

const Facultades = require(
  '../../../../models/Facultades'
);

const crearError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const getInformesFinalesDocente = async (
  usuarioId
) => {
  const docente = await Docentes.findOne({
    where: {
      id_usuario: usuarioId,
    },
    attributes: ['id_docente'],
  });

  if (!docente) {
    throw crearError(
      404,
      'Docente no encontrado para el usuario logueado'
    );
  }

  const informes =
    await TrabajoSocialSeleccionado.findAll({
      where: {
        docente_id: docente.id_docente,
        informe_final_pdf: {
          [Op.ne]: null,
        },
        estado_informe_final: {
          [Op.in]: [
            'pendiente',
            'aprobado',
            'rechazado',
          ],
        },
        carta_termino_pdf: {
          [Op.ne]: null,
        },
      },
      include: [
        {
          model: Estudiantes,
          attributes: [
            'nombre_estudiante',
            'codigo',
          ],
        },
        {
          model: ProgramasAcademicos,
          attributes: [
            'nombre_programa',
          ],
        },
        {
          model: Facultades,
          as: 'Facultad',
          attributes: [
            'nombre_facultad',
          ],
        },
      ],
      attributes: [
        'id',
        'informe_final_pdf',
        'archivo_plan_social',
        'estado_informe_final',
        'createdAt',
        'certificado_final',
        'tipo_servicio_social',
        'usuario_id',
      ],
    });

  const rechazados = informes.filter(informe => informe.estado_informe_final === 'rechazado');
  if (!rechazados.length) return informes;

  const observaciones = await Observacion.findAll({
    where: { trabajo_id: rechazados.map(informe => informe.id), tipo: 'rechazo_informe' },
    attributes: ['trabajo_id', 'observacion'],
    order: [['createdAt', 'DESC'], ['id', 'DESC']],
    raw: true,
  });

  const motivos = new Map();
  for (const nota of observaciones) {
    if (!motivos.has(nota.trabajo_id)) motivos.set(nota.trabajo_id, nota.observacion);
  }
  for (const informe of rechazados) {
    informe.setDataValue('motivo_revision', motivos.get(informe.id) || null);
  }
  return informes;
};

module.exports = {
  getInformesFinalesDocente,
};