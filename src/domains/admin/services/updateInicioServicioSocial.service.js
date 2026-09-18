const SystemConfig = require('../../../../models/SystemConfig');

const updateInicioServicioSocial = async (
    inicio_servicio_social_habilitado
) => {
    if (
        inicio_servicio_social_habilitado === undefined ||
        inicio_servicio_social_habilitado === null
    ) {
        const error = new Error(
            'El campo inicio_servicio_social_habilitado es requerido'
        );
        error.statusCode = 400;
        throw error;
    }

    const nuevoValor =
        Number(inicio_servicio_social_habilitado) === 1 ||
        inicio_servicio_social_habilitado === true
            ? 1
            : 0;

    const config = await SystemConfig.findByPk(1);

    if (!config) {
        const error = new Error('Configuración no encontrada');
        error.statusCode = 404;
        throw error;
    }

    config.inicio_servicio_social_habilitado = nuevoValor;
    config.updated_at = new Date();

    await config.save();

    return {
        message: 'Configuración de inicio de servicio social actualizada',
        inicio_servicio_social_habilitado:
            Number(config.inicio_servicio_social_habilitado) === 1
    };
};

module.exports = {
    updateInicioServicioSocial
};