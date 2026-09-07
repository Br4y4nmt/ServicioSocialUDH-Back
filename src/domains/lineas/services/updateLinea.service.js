const LineaDeAccion = require('../../../../models/LineaDeAccion');

const updateLinea = async (id_linea, nombre_linea) => {
    const linea = await LineaDeAccion.findByPk(id_linea);

    if (!linea) {
        const error = new Error('Línea de acción no encontrada');
        error.statusCode = 404;
        throw error;
    }

    await linea.update({
        nombre_linea
    });

    return linea;
};

module.exports = {
    updateLinea
};