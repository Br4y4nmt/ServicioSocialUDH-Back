const Docentes = require('../../../../models/Docentes');
const ProgramasAcademicos = require('../../../../models/ProgramasAcademicos');

const getDocentesByPrograma = async (programa_id) => {
    const docentes = await Docentes.findAll({
        where: {
            programa_academico_id: programa_id
        },
        include: {
            model: ProgramasAcademicos,
            attributes: ['nombre_programa']
        }
    });

    if (docentes.length === 0) {
        const error = new Error(
            'No se encontraron docentes para este programa académico.'
        );
        error.statusCode = 404;
        throw error;
    }

    return docentes;
};

module.exports = {
    getDocentesByPrograma
};