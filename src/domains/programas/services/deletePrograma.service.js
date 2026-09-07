const ProgramasAcademicos = require('../../../../models/ProgramasAcademicos');

const deletePrograma = async (id_programa) => {
    const programa = await ProgramasAcademicos.findByPk(id_programa);

    if (!programa) {
        const error = new Error('Programa académico no encontrado');
        error.statusCode = 404;
        throw error;
    }

    await programa.destroy();

    return {
        message: 'Programa académico eliminado exitosamente.'
    };
};

module.exports = {
    deletePrograma
};