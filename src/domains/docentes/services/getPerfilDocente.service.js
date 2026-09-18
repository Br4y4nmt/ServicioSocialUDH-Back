const Docentes = require('../../../../models/Docentes');
const Facultades = require('../../../../models/Facultades');
const ProgramasAcademicos = require('../../../../models/ProgramasAcademicos');

const getPerfilDocente = async (idUsuario) => {
    const docente = await Docentes.findOne({
        where: {
            id_usuario: idUsuario
        },
        attributes: [
            'dni',
            'celular',
            'facultad_id',
            'programa_academico_id'
        ],
        include: [
            {
                model: Facultades,
                as: 'Facultade',
                attributes: ['nombre_facultad']
            },
            {
                model: ProgramasAcademicos,
                as: 'ProgramasAcademico',
                attributes: ['nombre_programa']
            }
        ]
    });

    if (!docente) {
        const error = new Error('Docente no encontrado');
        error.statusCode = 404;
        throw error;
    }

    return {
        dni: docente.dni,
        celular: docente.celular,
        facultad_id: docente.facultad_id,
        facultad_nombre: docente.Facultade?.nombre_facultad || null,
        programa_id: docente.programa_academico_id,
        programa_nombre: docente.ProgramasAcademico?.nombre_programa || null
    };
};

module.exports = {
    getPerfilDocente
};