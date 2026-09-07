const LineaDeAccion = require('../../../../models/LineaDeAccion');

const createLinea = async (nombre_linea) => {
    const nuevaLinea = await LineaDeAccion.create({
        nombre_linea
    });

    return nuevaLinea;
};

module.exports = {
    createLinea
};