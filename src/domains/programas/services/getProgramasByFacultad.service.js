const ProgramasAcademicos = require('../../../../models/ProgramasAcademicos');

const getProgramasByFacultad = async (id_facultad) => {
    return await ProgramasAcademicos.findAll({
        where: { id_facultad }
    });
};

module.exports = {
    getProgramasByFacultad
};