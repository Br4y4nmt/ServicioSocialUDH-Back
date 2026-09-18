const CronogramaActividad = require(
    '../../../../models/CronogramaActividad'
);

const updateEstadoActividad = async (
    id,
    estado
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

    const estadosPermitidos = [
        'aprobado',
        'observado',
        'pendiente'
    ];

    if (!estadosPermitidos.includes(estado)) {
        const error = new Error(
            'Estado inválido'
        );
        error.statusCode = 400;
        throw error;
    }

    actividad.estado = estado;

    if (estado === 'aprobado') {
        actividad.correccion_habilitada = false;
    }

    await actividad.save();

    return {
        message:
            'Estado actualizado correctamente',
        estado:
            actividad.estado,
        correccion_habilitada:
            actividad.correccion_habilitada
    };
};

module.exports = {
    updateEstadoActividad
};