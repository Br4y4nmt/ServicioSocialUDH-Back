const SystemConfig = require('../../../../models/SystemConfig');

const getSubidaPlanServicioSocial = async () => {
    const config = await SystemConfig.findByPk(1);

    if (!config) {
        const error = new Error('Configuración no encontrada');
        error.statusCode = 404;
        throw error;
    }

    return {
        subida_plan_servicio_social_habilitada:
            Number(config.subida_plan_servicio_social_habilitada) === 1
    };
};

module.exports = {
    getSubidaPlanServicioSocial
};