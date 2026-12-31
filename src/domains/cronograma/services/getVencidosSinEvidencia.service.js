const Foto = require('../../../../models/EvidenciaActividad');
const { admiteHabilitacion } = require('./habilitacionExcepcional.service');
const { plazosVigentes } = require('./plazosVigentes');
const { plazoActual } = require('../utils/plazos');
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

const { agruparIntegrantes } = require('../../integrantes/services/datosIntegrantes');

const getVencidosSinEvidencia = async (incluirCorrecciones = false) => {
  const ahora = new Date();

  const pendientes = [{
    id: Foto.filtroActividad(false),
    fecha_fin_primero: { [Op.ne]: null },
  }];
  if (incluirCorrecciones) pendientes.push({ estado: 'observado', fecha_limite_reenvio: { [Op.ne]: null } });

  const actividades = await CronogramaActividades.findAll({
      where: { [Op.or]: pendientes },
      attributes: [
        'id',
        'trabajo_social_id',
        'actividad',
        'fecha',
        'fecha_fin',
        'fecha_fin_primero',
        'plazos_evidencia',
        'estado',
        'correccion_habilitada',
        'fecha_observacion',
        'fecha_limite_reenvio',
      ],
    });

  const actividadesVencidas =
    (await plazosVigentes(actividades))
      .map((item) => {

        const plazo = plazoActual(item, ahora);
        if (!admiteHabilitacion(item, plazo)) return null;
        const { limite: fechaLimite, tipo: tipoPlazo } = plazo;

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
            item.estado === 'observado' ? 'observado' : 'no_enviado',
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
        estado_plan_labor_social: 'aceptado',
        conformidad_plan_social: 'aceptado',
        solicitud_termino: { [Op.notIn]: ['solicitada', 'aprobada'] },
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

  const integrantesPorTrabajo = await agruparIntegrantes(idsTrabajosGrupales);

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
