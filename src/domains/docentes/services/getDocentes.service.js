const Docentes = require('../../../../models/Docentes');
const ProgramasAcademicos = require('../../../../models/ProgramasAcademicos');
const Facultades = require('../../../../models/Facultades');

const getDocentes = async () => {
    return await Docentes.findAll({
        include: [
            {
                model: ProgramasAcademicos,
                as: 'ProgramaDelDocente',
                attributes: ['nombre_programa']
            },
            {
                model: Facultades,
                as: 'Facultade',
                attributes: ['nombre_facultad']
            }
        ]
    });
};

module.exports = {
    getDocentes
};