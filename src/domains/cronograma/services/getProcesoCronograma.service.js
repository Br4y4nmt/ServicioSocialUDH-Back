const CronogramaActividad = require(
    '../../../../models/CronogramaActividad'
);

const TrabajoSocialSeleccionado = require(
    '../../../../models/TrabajoSocialSeleccionado'
);

const Estudiantes = require(
    '../../../../models/Estudiantes'
);

const {
    obtenerFechaCalendario,
    sumarDiasCalendario,
    crearFechaPeru
} = require('../utils/fechas.util');

const getProcesoCronograma = async (
    trabajoSocialId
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
                    'usuario_id',
                    'tipo_servicio_social',
                    'createdAt'
                ],
                include: [
                    {
                        model: Estudiantes,
                        attributes: [
                            'nombre_estudiante'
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
                'resultados',
                'observacion',
                'estado',
                'fecha_fin_primero',
                'fecha_observacion',
                'fecha_limite_reenvio',
                'correccion_habilitada',
                'evidencia',
                'createdAt',
                'updatedAt'
            ],
            order: [
                ['fecha', 'ASC'],
                ['id', 'ASC']
            ]
        });

    const ahora = new Date();

    const cronograma = actividades.map(
        (actividad) => {
            const item = actividad.get({
                plain: true
            });

            let fechaInicioPermitida = null;
            let fechaLimite = null;
            let tipoPlazo = 'normal';
            let fechaLimiteCalendario = null;

            if (
                item.estado === 'observado' &&
                item.correccion_habilitada === true &&
                item.fecha_limite_reenvio
            ) {
                tipoPlazo = 'reenvio';

                if (item.fecha_observacion) {
                    const inicioReenvio = new Date(
                        item.fecha_observacion
                    );

                    if (
                        !Number.isNaN(
                            inicioReenvio.getTime()
                        )
                    ) {
                        fechaInicioPermitida =
                            inicioReenvio;
                    }
                }

                const limiteReenvio = new Date(
                    item.fecha_limite_reenvio
                );

                if (
                    !Number.isNaN(
                        limiteReenvio.getTime()
                    )
                ) {
                    fechaLimite =
                        limiteReenvio;
                }
            } else if (
                item.fecha_fin_primero
            ) {
                const fechaBaseCalendario =
                    obtenerFechaCalendario(
                        item.fecha_fin_primero
                    );

                if (fechaBaseCalendario) {
                    const inicioCalendario =
                        sumarDiasCalendario(
                            fechaBaseCalendario,
                            -5
                        );

                    fechaLimiteCalendario =
                        sumarDiasCalendario(
                            fechaBaseCalendario,
                            10
                        );

                    fechaInicioPermitida =
                        crearFechaPeru(
                            inicioCalendario,
                            0,
                            0,
                            0,
                            0
                        );

                    fechaLimite =
                        crearFechaPeru(
                            fechaLimiteCalendario,
                            23,
                            59,
                            59,
                            999
                        );
                }
            }

            let estadoPlazo = 'sin_fecha';

            const fechasValidas =
                fechaInicioPermitida &&
                fechaLimite &&
                !Number.isNaN(
                    fechaInicioPermitida.getTime()
                ) &&
                !Number.isNaN(
                    fechaLimite.getTime()
                );

            if (fechasValidas) {
                if (tipoPlazo === 'reenvio') {
                    if (
                        ahora < fechaInicioPermitida
                    ) {
                        estadoPlazo =
                            'aun_no_habilitado';
                    } else if (
                        ahora > fechaLimite
                    ) {
                        estadoPlazo =
                            'vencido';
                    } else {
                        estadoPlazo =
                            'a_tiempo';
                    }
                } else {
                    if (item.evidencia) {
                        const fechaEnvioCalendario =
                            obtenerFechaCalendario(
                                item.fecha_fin
                            );

                        if (
                            fechaEnvioCalendario &&
                            fechaLimiteCalendario
                        ) {
                            if (
                                fechaEnvioCalendario <=
                                fechaLimiteCalendario
                            ) {
                                estadoPlazo =
                                    'a_tiempo';
                            } else {
                                estadoPlazo =
                                    'vencido';
                            }
                        } else {
                            estadoPlazo =
                                'a_tiempo';
                        }
                    } else if (
                        ahora < fechaInicioPermitida
                    ) {
                        estadoPlazo =
                            'aun_no_habilitado';
                    } else if (
                        ahora > fechaLimite
                    ) {
                        estadoPlazo =
                            'vencido';
                    } else {
                        estadoPlazo =
                            'a_tiempo';
                    }
                }
            }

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
                resultados:
                    item.resultados,
                observacion:
                    item.observacion,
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
                nombre_estudiante:
                    trabajoPlain.Estudiante
                        ?.nombre_estudiante ||
                    null
            }
        },
        total_actividades:
            cronograma.length,
        actividades:
            cronograma
    };
};

module.exports = {
    getProcesoCronograma
};