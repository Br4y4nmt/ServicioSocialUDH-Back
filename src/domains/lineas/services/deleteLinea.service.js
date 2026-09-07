const LineaDeAccion = require('../../../../models/LineaDeAccion');

const deleteLinea = async (id_linea) => {
    const linea = await LineaDeAccion.findByPk(id_linea);

    if (!linea) {
        const error = new Error('Línea de acción no encontrada');
        error.statusCode = 404;
        throw error;
    }

    await linea.destroy();

    return {
        message: 'Línea de acción eliminada exitosamente.'
    };
};

module.exports = {
    deleteLinea
};