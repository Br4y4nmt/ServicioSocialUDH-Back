const SystemConfig = require('../../../../models/SystemConfig');

const updateSubidaPlanServicioSocial = async (
    subida_plan_servicio_social_habilitada
) => {
    if (
        subida_plan_servicio_social_habilitada === undefined ||
        subida_plan_servicio_social_habilitada === null
    ) {
        const error = new Error(
            'El campo subida_plan_servicio_social_habilitada es requerido'
        );
        error.statusCode = 400;
        throw error;
    }

    const nuevoValor =
        Number(subida_plan_servicio_social_habilitada) === 1 ||
        subida_plan_servicio_social_habilitada === true
            ? 1
            : 0;

    const config = await SystemConfig.findByPk(1);

    if (!config) {
        const error = new Error('Configuración no encontrada');
        error.statusCode = 404;
        throw error;
    }

    config.subida_plan_servicio_social_habilitada = nuevoValor;
    config.updated_at = new Date();

    await config.save();

    return {
        message: 'Configuración de subida del plan de servicio social actualizada',
        subida_plan_servicio_social_habilitada:
            Number(config.subida_plan_servicio_social_habilitada) === 1
    };
};

module.exports = {
    updateSubidaPlanServicioSocial
};