const { Op } = require('sequelize');

const CronogramaActividades = require(
  '../../../../models/CronogramaActividad'
);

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

const IntegranteGrupo = require(
  '../../../../models/IntegranteGrupo'
);

const getVencidosSinEvidencia = async () => {
  const ahora = new Date();

  const actividadesSinEvidencia =
    await CronogramaActividades.findAll({
      where: {
        [Op.and]: [
          {
            [Op.or]: [
              { evidencia: null },
              { evidencia: '' },
            ],
          },
          {
            fecha_fin_primero: {
              [Op.ne]: null,
            },
          },
        ],
      },
      attributes: [
        'id',
        'trabajo_social_id',
        'actividad',
        'fecha',
        'fecha_fin',
        'fecha_fin_primero',
        'estado',
        'evidencia',
        'correccion_habilitada',
        'fecha_observacion',
        'fecha_limite_reenvio',
      ],
    });

  const actividadesVencidas =
    actividadesSinEvidencia
      .map((actividad) => {
        const item = actividad.get({
          plain: true,
        });

        let fechaLimite = null;
        let tipoPlazo = 'normal';

        if (
          item.estado === 'observado' &&
          item.correccion_habilitada === true &&
          item.fecha_limite_reenvio
        ) {
          tipoPlazo = 'reenvio';

          fechaLimite = new Date(
            item.fecha_limite_reenvio
          );
        } else if (item.fecha_fin_primero) {
          const fechaBase = new Date(
            item.fecha_fin_primero
          );

          if (
            !Number.isNaN(
              fechaBase.getTime()
            )
          ) {
            fechaLimite = new Date(
              fechaBase
            );

            fechaLimite.setDate(
              fechaLimite.getDate() + 10
            );

            fechaLimite.setHours(
              23,
              59,
              59,
              999
            );
          }
        }

        if (
          !fechaLimite ||
          Number.isNaN(
            fechaLimite.getTime()
          )
        ) {
          return null;
        }

        if (ahora <= fechaLimite) {
          return null;
        }

        return {
          id: item.id,
          trabajo_social_id:
            item.trabajo_social_id,
          actividad:
            item.actividad,
          fecha:
            item.fecha,
          fecha_fin:
            item.fecha_fin,
          fecha_fin_primero:
            item.fecha_fin_primero,
          evidencia:
            item.evidencia,
          estado:
            item.estado,
          correccion_habilitada:
            item.correccion_habilitada,
          fecha_limite_reenvio:
            item.fecha_limite_reenvio,
          tipo_plazo:
            tipoPlazo,
          fecha_limite_actual:
            fechaLimite.toISOString(),
          estado_plazo:
            'vencido',
          estado_evidencia:
            'no_enviado',
        };
      })
      .filter(Boolean);

  if (actividadesVencidas.length === 0) {
    return [];
  }

  const trabajosIds = [
    ...new Set(
      actividadesVencidas.map(
        (actividad) =>
          actividad.trabajo_social_id
      )
    ),
  ];

  const trabajos =
    await TrabajoSocialSeleccionado.findAll({
      where: {
        id: {
          [Op.in]: trabajosIds,
        },
      },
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
      const item = integrante.get({
        plain: true,
      });

      const trabajoId =
        item.trabajo_social_id;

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
      ].push(item);
    }
  );

  const actividadesPorTrabajo = {};

  actividadesVencidas.forEach(
    (actividad) => {
      const trabajoId =
        actividad.trabajo_social_id;

      if (
        !actividadesPorTrabajo[
          trabajoId
        ]
      ) {
        actividadesPorTrabajo[
          trabajoId
        ] = [];
      }

      actividadesPorTrabajo[
        trabajoId
      ].push(actividad);
    }
  );

  const data = trabajos.map(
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

      const vencidas =
        actividadesPorTrabajo[
          trabajoPlain.id
        ] || [];

      return {
        ...trabajoPlain,

        integrantes_grupo:
          esGrupal
            ? integrantesPorTrabajo[
                trabajoPlain.id
              ] || []
            : [],

        total_actividades_vencidas:
          vencidas.length,

        actividades_vencidas:
          vencidas,
      };
    }
  );

  return data;
};

module.exports = {
  getVencidosSinEvidencia,
};