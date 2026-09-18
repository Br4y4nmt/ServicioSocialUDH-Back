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

  return informes;
};

module.exports = {
  getInformesFinalesDocente,
};