const SystemConfig = require('../../../../models/SystemConfig');

const getRegistroConfig = async () => {
    const config = await SystemConfig.findByPk(1);

    if (!config) {
        const error = new Error('Configuración no encontrada');
        error.statusCode = 404;
        throw error;
    }

    return {
        registro_habilitado: Number(config.registro_habilitado) === 1
    };
};

module.exports = {
    getRegistroConfig
};