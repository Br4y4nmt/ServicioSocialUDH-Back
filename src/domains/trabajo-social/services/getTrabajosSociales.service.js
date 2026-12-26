const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const { agruparIntegrantes } = require('../../integrantes/services/datosIntegrantes');

const Estudiantes = require(
  '../../../../models/Estudiantes'
);

const ProgramasAcademicos = require(
  '../../../../models/ProgramasAcademicos'
);

const Docentes = require(
  '../../../../models/Docentes'
);

const getTrabajosSociales = async ({ usuarioDocente } = {}) => {
  if (usuarioDocente === null) return [];
  const trabajos =
    await TrabajoSocialSeleccionado.findAll({
      include: [
        {
          model: Estudiantes,
          attributes: [
            'nombre_estudiante', 'codigo',
          ],
          required: false,
        },
        {
          model: ProgramasAcademicos,
          attributes: [
            'nombre_programa',
          ],
          required: false,
        },
        {
          model: Docentes,
          as: 'Docente',
          attributes: [
            'nombre_docente',
          ],
          required: usuarioDocente !== undefined,
          ...(usuarioDocente !== undefined && { where: { id_usuario: usuarioDocente } }),
        },
      ],
      order: [
        ['createdAt', 'DESC'],
      ],
    });

  const idsTrabajosGrupales =
    trabajos
      .filter(
        (trabajo) =>
          (
            trabajo.tipo_servicio_social ||
            ''
          )
            .toString()
            .trim()
            .toLowerCase() === 'grupal'
      )
      .map(
        (trabajo) => trabajo.id
      );

  const integrantesPorTrabajo = await agruparIntegrantes(idsTrabajosGrupales);

  return trabajos.map(
    (trabajo) => {
      const trabajoPlain =
        trabajo.get({
          plain: true,
        });

      const esGrupal =
        (
          trabajoPlain.tipo_servicio_social ||
          ''
        )
          .toString()
          .trim()
          .toLowerCase() === 'grupal';

      return {
        ...trabajoPlain,
        integrantes_grupo:
          esGrupal
            ? integrantesPorTrabajo[
                trabajoPlain.id
              ] || []
            : [],
      };
    }
  );
};

module.exports = {
  getTrabajosSociales,
};