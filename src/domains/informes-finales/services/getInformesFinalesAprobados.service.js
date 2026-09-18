const { Op } = require('sequelize');

const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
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

const getInformesFinalesAprobados = async () => {
  const informes =
    await TrabajoSocialSeleccionado.findAll({
      where: {
        informe_final_pdf: {
          [Op.ne]: null,
        },
        estado_informe_final: 'aprobado',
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
      order: [
        ['createdAt', 'DESC'],
      ],
    });

  return informes;
};

module.exports = {
  getInformesFinalesAprobados,
};