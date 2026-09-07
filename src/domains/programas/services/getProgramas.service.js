const Facultades = require('../../../../models/Facultades');
const ProgramasAcademicos = require('../../../../models/ProgramasAcademicos');

const getProgramas = async () => {
    return await ProgramasAcademicos.findAll({
        include: {
            model: Facultades,
            attributes: ['id_facultad', 'nombre_facultad']
        }
    });
};

module.exports = {
    getProgramas
};