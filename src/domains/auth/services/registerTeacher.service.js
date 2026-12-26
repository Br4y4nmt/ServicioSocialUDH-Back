const { validarProgramaDocente } = require('../../docentes/services/programaDocente');
const { crearUsuarioConPerfil } = require('./crearUsuarioConPerfil');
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

    const facultadId = await validarProgramaDocente(programa_academico_id, facultad_id);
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

    const { usuario, perfil: docente } = await crearUsuarioConPerfil({
        email,
        dni,
        whatsapp,
        rol_id: rolDocente.id_rol,
        primera_vez: true
    }, Docentes, {
        programa_academico_id
    });

    return {
        message: 'Docente y usuario creados correctamente',
        docente: { ...Docentes.conContacto(docente, usuario), facultad_id: facultadId },
        usuario
    };
};

module.exports = {
    registerTeacher
};