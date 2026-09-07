const Facultades = require('../../../../models/Facultades');

const deleteFacultad = async (id_facultad) => {
    const facultad = await Facultades.findByPk(id_facultad);

    if (!facultad) {
        const error = new Error('Facultad no encontrada');
        error.statusCode = 404;
        throw error;
    }

    await facultad.destroy();

    return {
        message: 'Facultad eliminada exitosamente.'
    };
};

module.exports = {
    deleteFacultad
};