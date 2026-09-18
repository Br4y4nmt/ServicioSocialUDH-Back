const CronogramaActividad = require(
    '../../../../models/CronogramaActividad'
);

const TrabajoSocialSeleccionado = require(
    '../../../../models/TrabajoSocialSeleccionado'
);

const {
    eliminarEvidencia
} = require('../utils/evidencia.util');

const crearError = (
    message,
    statusCode,
    detalles = null
) => {
    const error = new Error(message);
    error.statusCode = statusCode;

    if (detalles) {
        error.detalles = detalles;
    }

    return error;
};

const uploadEvidencia = async ({
    actividadId,
    estado,
    archivo
}) => {
    const actividad = await CronogramaActividad.findByPk(
        actividadId,
        {
            include: {
                model: TrabajoSocialSeleccionado,
                as: 'trabajoSocial'
            }
        }
    );

    if (!actividad) {
        throw crearError(
            'Actividad no encontrada',
            404
        );
    }

    if (
        !actividad.trabajoSocial ||
        actividad.trabajoSocial.estado_plan_labor_social !==
            'aceptado'
    ) {
        throw crearError(
            'No puedes subir evidencias porque tu plan aún no ha sido aceptado por el docente.',
            403
        );
    }

    if (
        actividad.trabajoSocial.estado_carta ===
            'solicitada' ||
        actividad.trabajoSocial.estado_carta ===
            'aprobada'
    ) {
        throw crearError(
            'No puedes subir evidencias porque tu carta de término ya fue solicitada o aprobada.',
            403
        );
    }

    if (!archivo) {
        throw crearError(
            'Debes seleccionar una evidencia.',
            400
        );
    }

    const fechaActual = new Date();

    const esReenvioObservado =
        actividad.estado === 'observado' &&
        actividad.correccion_habilitada === true &&
        actividad.fecha_limite_reenvio;

    if (esReenvioObservado) {
        const fechaLimiteReenvio = new Date(
            actividad.fecha_limite_reenvio
        );

        if (fechaActual > fechaLimiteReenvio) {
            throw crearError(
                'El plazo adicional para corregir la evidencia ha finalizado.',
                400,
                {
                    fecha_observacion:
                        actividad.fecha_observacion,
                    permitido_hasta:
                        actividad.fecha_limite_reenvio
                }
            );
        }

        const evidenciaAnterior =
            actividad.evidencia;

        actividad.evidencia =
            archivo.filename;

        actividad.estado =
            'pendiente';

        actividad.correccion_habilitada =
            false;

        actividad.fecha_fin =
            fechaActual
                .toISOString()
                .split('T')[0];

        await actividad.save();

        if (evidenciaAnterior) {
            await eliminarEvidencia(
                evidenciaAnterior
            );
        }

        return {
            message:
                'Evidencia corregida enviada correctamente. Será revisada nuevamente por el docente.',
            filename:
                actividad.evidencia,
            fecha_fin:
                actividad.fecha_fin,
            estado:
                actividad.estado,
            correccion_habilitada:
                actividad.correccion_habilitada,
            fecha_observacion:
                actividad.fecha_observacion,
            fecha_limite_reenvio:
                actividad.fecha_limite_reenvio
        };
    }

    if (
        actividad.estado === 'observado' &&
        !actividad.correccion_habilitada
    ) {
        throw crearError(
            'Primero debes habilitar la corrección de la evidencia observada.',
            403
        );
    }

    if (actividad.evidencia) {
        throw crearError(
            'Ya existe una evidencia para esta actividad.',
            400
        );
    }

    if (!actividad.fecha_fin_primero) {
        throw crearError(
            'La actividad no tiene una fecha configurada para subir evidencia.',
            400
        );
    }

    const fechaPermitida = new Date(
        actividad.fecha_fin_primero
    );

    const fechaMinima =
        new Date(fechaPermitida);

    fechaMinima.setDate(
        fechaMinima.getDate() - 5
    );

    const fechaMaxima =
        new Date(fechaPermitida);

    fechaMaxima.setDate(
        fechaMaxima.getDate() + 10
    );

    if (
        fechaActual < fechaMinima ||
        fechaActual > fechaMaxima
    ) {
        throw crearError(
            'La fecha actual no está dentro del rango permitido para subir evidencia.',
            400,
            {
                permitidoDesde:
                    fechaMinima
                        .toISOString()
                        .split('T')[0],

                permitidoHasta:
                    fechaMaxima
                        .toISOString()
                        .split('T')[0],

                hoy:
                    fechaActual
                        .toISOString()
                        .split('T')[0]
            }
        );
    }

    actividad.fecha_fin =
        fechaActual
            .toISOString()
            .split('T')[0];

    actividad.estado =
        estado || 'pendiente';

    actividad.evidencia =
        archivo.filename;

    actividad.correccion_habilitada =
        false;

    await actividad.save();

    return {
        message:
            'Evidencia y datos guardados con éxito',
        filename:
            actividad.evidencia,
        fecha_fin:
            actividad.fecha_fin,
        estado:
            actividad.estado,
        correccion_habilitada:
            actividad.correccion_habilitada
    };
};

module.exports = {
    uploadEvidencia
};