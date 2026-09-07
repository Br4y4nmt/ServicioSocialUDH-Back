const SystemConfig = require('../../../../models/SystemConfig');

const getInicioServicioSocial = async () => {
    const config = await SystemConfig.findByPk(1);

    if (!config) {
        const error = new Error('Configuración no encontrada');
        error.statusCode = 404;
        throw error;
    }

    return {
        inicio_servicio_social_habilitado:
            Number(config.inicio_servicio_social_habilitado) === 1
    };
};

module.exports = {
    getInicioServicioSocial
};