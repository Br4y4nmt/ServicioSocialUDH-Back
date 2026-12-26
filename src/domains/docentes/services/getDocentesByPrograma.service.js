const { Docentes } = require('../../../../models');
const { incluirProgramaDocente, datosDocente } = require('./programaDocente');

const getDocentesByPrograma = async (programa_id) => {
    const docentes = await Docentes.findAll({
        where: {
            programa_academico_id: programa_id
        },
        include: [incluirProgramaDocente()]
    });

    if (docentes.length === 0) {
        const error = new Error(
            'No se encontraron docentes para este programa académico.'
        );
        error.statusCode = 404;
        throw error;
    }

    return docentes.map(fila => {
        const { ProgramaDelDocente, Facultade, ...docente } = datosDocente(fila);
        return { ...docente, ProgramasAcademico: ProgramaDelDocente };
    });
};

module.exports = {
    getDocentesByPrograma
};