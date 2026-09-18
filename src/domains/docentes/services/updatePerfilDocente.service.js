const { Op } = require('sequelize');
const Docentes = require('../../../../models/Docentes');
const Usuario = require('../../../../models/Usuario');

const updatePerfilDocente = async ({
    nombre_docente,
    celular,
    id_usuario,
    dni,
    firma_digital
}) => {
    if (!dni || !/^\d{8}$/.test(dni)) {
        const error = new Error(
            'DNI inválido. Debe tener exactamente 8 dígitos.'
        );
        error.statusCode = 400;
        throw error;
    }

    const docente = await Docentes.findOne({
        where: {
            id_usuario
        }
    });

    if (!docente) {
        const error = new Error('Docente no encontrado');
        error.statusCode = 404;
        throw error;
    }

    const otroDocente = await Docentes.findOne({
        where: {
            dni,
            id_docente: {
                [Op.ne]: docente.id_docente
            }
        }
    });

    if (otroDocente) {
        const error = new Error(
            'Ya existe un docente con este DNI'
        );
        error.statusCode = 409;
        throw error;
    }

    const otroUsuario = await Usuario.findOne({
        where: {
            dni,
            id_usuario: {
                [Op.ne]: id_usuario
            }
        }
    });

    if (otroUsuario) {
        const error = new Error(
            'Ya existe un usuario con este DNI'
        );
        error.statusCode = 409;
        throw error;
    }

    docente.nombre_docente = nombre_docente;
    docente.celular = celular;
    docente.dni = dni;

    if (firma_digital) {
        docente.firma_digital = firma_digital;
    }

    await docente.save();

    const usuario = await Usuario.findByPk(id_usuario);

    if (usuario) {
        usuario.dni = dni;
        usuario.whatsapp = celular || '';

        if (usuario.primera_vez === true) {
            usuario.primera_vez = false;
        }

        await usuario.save({
            fields: [
                'dni',
                'whatsapp',
                'primera_vez'
            ]
        });
    }

    return {
        message: 'Docente actualizado correctamente'
    };
};

module.exports = {
    updatePerfilDocente
};