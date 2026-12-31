const { omisionesTrabajo } = require('./habilitacionExcepcional.service');
const { plazosVigentes, historial } = require('./plazosVigentes');
const { permitir } = require('./permisosEvidencia');
const CronogramaActividad = require(
    '../../../../models/CronogramaActividad'
);

const TrabajoSocialSeleccionado = require(
    '../../../../models/TrabajoSocialSeleccionado'
);

const Estudiantes = require(
    '../../../../models/Estudiantes'
);

const { plazoActual } = require('../utils/plazos');

const getProcesoCronograma = async (
    trabajoSocialId, actor
) => {
    const trabajoId = Number(
        trabajoSocialId
    );

    if (
        !Number.isInteger(trabajoId) ||
        trabajoId <= 0
    ) {
        const error = new Error(
            'ID de trabajo social inválido'
        );
        error.statusCode = 400;
        throw error;
    }

    const trabajo =
        await TrabajoSocialSeleccionado.findByPk(
            trabajoId,
            {
                attributes: [
                    'id',
                    'usuario_id', 'docente_id', 'programa_academico_id',
                    'estado_plan_labor_social', 'conformidad_plan_social', 'solicitud_termino',
                    'tipo_servicio_social',
                    'createdAt'
                ],
                include: [
                    {
                        model: Estudiantes,
                        attributes: [
                            'nombre_estudiante', 'codigo'
                        ],
                        required: false
                    }
                ]
            }
        );

    if (!trabajo) {
        const error = new Error(
            'Trabajo social no encontrado'
        );
        error.statusCode = 404;
        throw error;
    }

    await permitir(trabajo, actor, 'leer');
    const trabajoPlain = trabajo.get({
        plain: true
    });

    const actividades =
        await CronogramaActividad.findAll({
            where: {
                trabajo_social_id: trabajoId
            },
            attributes: [
                'id',
                'trabajo_social_id',
                'actividad',
                'justificacion',
                'fecha',
                'fecha_fin',
                'horas',
                'resultados',
                'observacion',
                'estado',
                'fecha_fin_primero',
                'plazos_evidencia',
                'fecha_observacion',
                'fecha_limite_reenvio',
                'correccion_habilitada',
                'createdAt',
                'updatedAt'
            ],
            order: [
                ['fecha', 'ASC'],
                ['id', 'ASC']
            ]
        });

    const ahora = new Date();
    const gestor = actor.rol === 'gestor-udh';
    const admiteCambios = gestor && trabajo.estado_plan_labor_social === 'aceptado' &&
        trabajo.conformidad_plan_social === 'aceptado' &&
        !['solicitada', 'aprobada'].includes(trabajo.solicitud_termino);

    const registros = await historial(actividades);
    const items = await plazosVigentes(actividades, undefined, registros);
    const omisiones = admiteCambios ? omisionesTrabajo(items, registros, ahora) : null;
    const cronograma = items.map(
        (item) => {

            const plazo = plazoActual(item, ahora);
            const { inicio: fechaInicioPermitida, limite: fechaLimite,
                tipo: tipoPlazo, estado: estadoPlazo } = plazo;

            let estadoEvidencia =
                'no_enviado';

            if (item.evidencia) {
                switch (item.estado) {
                    case 'aprobado':
                        estadoEvidencia =
                            'aceptado';
                        break;

                    case 'observado':
                        estadoEvidencia =
                            'observado';
                        break;

                    case 'pendiente':
                        estadoEvidencia =
                            'pendiente';
                        break;

                    default:
                        estadoEvidencia =
                            'pendiente';
                        break;
                }
            }

            return {
                id:
                    item.id,
                trabajo_social_id:
                    item.trabajo_social_id,
                actividad:
                    item.actividad,
                justificacion:
                    item.justificacion,
                fecha:
                    item.fecha,
                fecha_fin:
                    item.fecha_fin,
                fecha_fin_primero:
                    item.fecha_fin_primero,
                horas: item.horas,
                resultados:
                    item.resultados,
                observacion:
                    item.observacion,
                evidencias: item.evidencias,
                evidencia:
                    item.evidencia,
                estado:
                    item.estado,
                correccion_habilitada:
                    item.correccion_habilitada,
                fecha_observacion:
                    item.fecha_observacion,
                fecha_limite_reenvio:
                    item.fecha_limite_reenvio,
                createdAt:
                    item.createdAt,
                updatedAt:
                    item.updatedAt,
                puede_habilitar: Boolean(omisiones?.pendientes.has(item.id)),
                ...(omisiones?.pendientes.has(item.id) && {
                    numero_omision: omisiones.pendientes.get(item.id).numero_omision,
                }),
                plazo_excepcional: item.plazo_excepcional,
                tipo_plazo:
                    tipoPlazo,
                fecha_inicio_permitida:
                    fechaInicioPermitida &&
                    !Number.isNaN(
                        fechaInicioPermitida.getTime()
                    )
                        ? fechaInicioPermitida.toISOString()
                        : null,
                fecha_limite_actual:
                    fechaLimite &&
                    !Number.isNaN(
                        fechaLimite.getTime()
                    )
                        ? fechaLimite.toISOString()
                        : null,
                estado_plazo:
                    estadoPlazo,
                estado_evidencia:
                    estadoEvidencia
            };
        }
    );

    return {
        trabajo: {
            id:
                trabajoPlain.id,
            usuario_id:
                trabajoPlain.usuario_id,
            tipo_servicio_social:
                trabajoPlain.tipo_servicio_social,
            createdAt:
                trabajoPlain.createdAt,
            estudiante: {
                ...(gestor && { codigo: trabajoPlain.Estudiante?.codigo }),
                nombre_estudiante:
                    trabajoPlain.Estudiante
                        ?.nombre_estudiante ||
                    null
            }
        },
        ...(omisiones?.pendientes.size && { aviso_omisiones: omisiones.resumen }),
        total_actividades:
            cronograma.length,
        actividades:
            cronograma
    };
};

module.exports = {
    getProcesoCronograma
};
