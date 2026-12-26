const { ProgramasAcademicos } = require('../../../../models');

function incluirProgramaDocente() {
    return {
        association: 'ProgramaDelDocente',
        required: false,
        attributes: ['id_programa', 'nombre_programa', 'id_facultad'],
        include: [{ association: 'Facultade', attributes: ['id_facultad', 'nombre_facultad'] }]
    };
}

function datosDocente(fila) {
    const { ProgramaDelDocente: programa, ...docente } = fila.get({ plain: true });
    return {
        ...docente,
        facultad_id: programa?.id_facultad ?? null,
        Facultade: programa?.Facultade ?? null,
        ProgramaDelDocente: programa ? {
            id_programa: programa.id_programa, nombre_programa: programa.nombre_programa
        } : null
    };
}

async function validarProgramaDocente(programaId, facultadId, transaction) {
    const programa = await ProgramasAcademicos.findByPk(programaId, {
        attributes: ['id_facultad'], transaction,
        lock: transaction?.LOCK.SHARE
    });
    if (!programa || (facultadId !== undefined && Number(facultadId) !== programa.id_facultad)) {
        throw Object.assign(new Error('Selecciona un programa académico de la facultad indicada.'), { statusCode: 400 });
    }
    return programa.id_facultad;
}

module.exports = { incluirProgramaDocente, datosDocente, validarProgramaDocente };
