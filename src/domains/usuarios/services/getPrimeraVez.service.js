const Usuario = require('../../../../models/Usuario');

const getPrimeraVez = async (id_usuario) => {
    const usuario = await Usuario.findByPk(id_usuario);

    if (!usuario) {
        const error = new Error('Usuario no encontrado');
        error.statusCode = 404;
        throw error;
    }

    return {
        primera_vez: usuario.primera_vez
    };
};

module.exports = { getPrimeraVez };