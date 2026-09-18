const CronogramaActividad = require(
    '../../../../models/CronogramaActividad'
);

const updateObservacion = async (
    id,
    observacion
) => {
    const actividad =
        await CronogramaActividad.findByPk(id);

    if (!actividad) {
        const error = new Error(
            'Actividad no encontrada'
        );
        error.statusCode = 404;
        throw error;
    }

    const fechaObservacion = new Date();

    const fechaLimiteReenvio =
        new Date(fechaObservacion);

    fechaLimiteReenvio.setDate(
        fechaLimiteReenvio.getDate() + 2
    );

    actividad.estado = 'observado';
    actividad.observacion = observacion;
    actividad.fecha_observacion =
        fechaObservacion;
    actividad.fecha_limite_reenvio =
        fechaLimiteReenvio;
    actividad.correccion_habilitada =
        false;

    await actividad.save();

    return {
        message:
            'Observación registrada exitosamente',
        observacion:
            actividad.observacion,
        estado:
            actividad.estado,
        fecha_observacion:
            actividad.fecha_observacion,
        fecha_limite_reenvio:
            actividad.fecha_limite_reenvio,
        correccion_habilitada:
            actividad.correccion_habilitada
    };
};

module.exports = {
    updateObservacion
};