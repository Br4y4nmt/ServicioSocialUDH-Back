const {
    Usuario,
    Docentes,
    Roles
} = require('../../../../models');

const registerTeacher = async ({
    email,
    dni,
    whatsapp,
    facultad_id,
    programa_academico_id
}) => {
    if (!email || !whatsapp || !facultad_id || !programa_academico_id) {
        const error = new Error('Faltan campos requeridos');
        error.statusCode = 400;
        throw error;
    }

    const existente = await Usuario.findOne({
        where: { email }
    });

    if (existente) {
        const error = new Error('El correo ya está registrado');
        error.statusCode = 409;
        throw error;
    }

    const rolDocente = await Roles.findOne({
        where: { nombre_rol: 'docente supervisor' }
    });

    if (!rolDocente) {
        const error = new Error('No se encontró el rol de docente');
        error.statusCode = 500;
        throw error;
    }

    const nuevoUsuario = await Usuario.create({
        email,
        dni,
        whatsapp,
        rol_id: rolDocente.id_rol,
        password: '',
        primera_vez: true
    });

    const nuevoDocente = await Docentes.create({
        email,
        dni,
        celular: whatsapp,
        facultad_id,
        programa_academico_id,
        id_usuario: nuevoUsuario.id_usuario
    });

    return {
        message: 'Docente y usuario creados correctamente',
        docente: nuevoDocente,
        usuario: nuevoUsuario
    };
};

module.exports = {
    registerTeacher
};