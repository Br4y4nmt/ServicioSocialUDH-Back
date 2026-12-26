const { Docentes } = require('../../../../models');
const { incluirProgramaDocente, datosDocente } = require('./programaDocente');

const getPerfilDocente = async (idUsuario) => {
    const docente = await Docentes.findOne({
        where: {
            id_usuario: idUsuario
        },
        attributes: ['programa_academico_id'],
        include: [
            { association: 'Usuario', attributes: ['dni', 'email', 'whatsapp'], required: true },
            incluirProgramaDocente()
        ]
    });

    if (!docente) {
        const error = new Error('Docente no encontrado');
        error.statusCode = 404;
        throw error;
    }

    const perfil = datosDocente(docente);
    return {
        dni: docente.Usuario.dni,
        email: docente.Usuario.email,
        celular: docente.Usuario.whatsapp,
        facultad_id: perfil.facultad_id,
        facultad_nombre: perfil.Facultade?.nombre_facultad || null,
        programa_id: docente.programa_academico_id,
        programa_nombre: perfil.ProgramaDelDocente?.nombre_programa || null
    };
};

module.exports = {
    getPerfilDocente
};