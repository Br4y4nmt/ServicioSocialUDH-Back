const CronogramaActividad = require(
    '../../../../models/CronogramaActividad'
);

const habilitarCorreccion = async (id) => {
    const actividad =
        await CronogramaActividad.findByPk(id);

    if (!actividad) {
        const error = new Error(
            'Actividad no encontrada'
        );
        error.statusCode = 404;
        throw error;
    }

    if (actividad.estado !== 'observado') {
        const error = new Error(
            'La actividad no está observada'
        );
        error.statusCode = 400;
        throw error;
    }

    if (!actividad.fecha_limite_reenvio) {
        const error = new Error(
            'No existe un plazo de corrección'
        );
        error.statusCode = 400;
        throw error;
    }

    const ahora = new Date();

    const fechaLimite = new Date(
        actividad.fecha_limite_reenvio
    );

    if (ahora > fechaLimite) {
        const error = new Error(
            'El plazo de corrección ha finalizado'
        );
        error.statusCode = 403;
        throw error;
    }

    actividad.correccion_habilitada = true;

    await actividad.save();

    return {
        message:
            'Corrección habilitada correctamente',
        correccion_habilitada: true
    };
};

module.exports = {
    habilitarCorreccion
};