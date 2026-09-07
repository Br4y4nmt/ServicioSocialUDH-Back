const Facultades = require('../../../../models/Facultades');

const updateFacultad = async (id_facultad, nombre_facultad) => {
    const facultad = await Facultades.findByPk(id_facultad);

    if (!facultad) {
        const error = new Error('Facultad no encontrada');
        error.statusCode = 404;
        throw error;
    }

    await facultad.update({
        nombre_facultad
    });

    return facultad;
};

module.exports = {
    updateFacultad
};