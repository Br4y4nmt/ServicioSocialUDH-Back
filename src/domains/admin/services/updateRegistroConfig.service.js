const SystemConfig = require('../../../../models/SystemConfig');

const updateRegistroConfig = async (registro_habilitado) => {
    const nuevoValor =
        Number(registro_habilitado) === 1 ||
        registro_habilitado === true
            ? 1
            : 0;

    const config = await SystemConfig.findByPk(1);

    if (!config) {
        const error = new Error('Configuración no encontrada');
        error.statusCode = 404;
        throw error;
    }

    config.registro_habilitado = nuevoValor;
    config.updated_at = new Date();

    await config.save();

    return {
        message: 'Configuración actualizada',
        registro_habilitado:
            Number(config.registro_habilitado) === 1
    };
};

module.exports = {
    updateRegistroConfig
};