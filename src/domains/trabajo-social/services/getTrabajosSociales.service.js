const { Op } = require('sequelize');

const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const IntegranteGrupo = require(
  '../../../../models/IntegranteGrupo'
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

const getTrabajosSociales = async () => {
  const trabajos =
    await TrabajoSocialSeleccionado.findAll({
      include: [
        {
          model: Estudiantes,
          attributes: [
            'nombre_estudiante',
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
          required: false,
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

  let integrantes = [];

  if (idsTrabajosGrupales.length > 0) {
    integrantes =
      await IntegranteGrupo.findAll({
        where: {
          trabajo_social_id: {
            [Op.in]:
              idsTrabajosGrupales,
          },
        },
        order: [
          [
            'trabajo_social_id',
            'ASC',
          ],
          [
            'id_integrante',
            'ASC',
          ],
        ],
      });
  }

  const integrantesPorTrabajo = {};

  integrantes.forEach(
    (integrante) => {
      const integrantePlain =
        integrante.get({
          plain: true,
        });

      const trabajoId =
        integrantePlain.trabajo_social_id;

      if (
        !integrantesPorTrabajo[
          trabajoId
        ]
      ) {
        integrantesPorTrabajo[
          trabajoId
        ] = [];
      }

      integrantesPorTrabajo[
        trabajoId
      ].push(integrantePlain);
    }
  );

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