const Facultades = require('../../../../models/Facultades');

const createFacultad = async (nombre_facultad) => {
    const nuevaFacultad = await Facultades.create({
        nombre_facultad
    });

    return nuevaFacultad;
};

module.exports = {
    createFacultad
};