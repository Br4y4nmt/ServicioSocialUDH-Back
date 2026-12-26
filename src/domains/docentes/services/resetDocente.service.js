const { validarProgramaDocente } = require('./programaDocente');
const { Op } = require('sequelize');
const { conCuentaDocente } = require('./conCuentaDocente');
const Usuario = require('../../../../models/Usuario');

const resetDocente = async (
    id_docente,
    {
        nombre_docente,
        email,
        facultad,
        programa_academico_id
    }
) => {
    return conCuentaDocente({ id_docente }, async (docente, usuario, transaction) => {
        if (!email || !facultad || !programa_academico_id) {
            const error = new Error(
                'Los campos email, facultad y programa_academico_id son obligatorios'
            );
            error.statusCode = 400;
            throw error;
        }

        await validarProgramaDocente(programa_academico_id, facultad, transaction);
        const usuarioExistente = await Usuario.findOne({
            where: {
                email,
                id_usuario: {
                    [Op.ne]: docente.id_usuario
                }
            },
            transaction
        });

        if (usuarioExistente) {
            const error = new Error(
                'El correo ya está registrado por otro usuario.'
            );
            error.statusCode = 409;
            throw error;
        }

        await docente.update(
            {
                nombre_docente: nombre_docente ?? null,
                programa_academico_id,
                firma_digital: null
            },
            {
                transaction
            }
        );

        await usuario.update(
            {
                email,
                dni: null,
                whatsapp: '',
                primera_vez: true
            },
            {
                transaction
            }
        );

        return {
            message: 'Docente y usuario actualizados correctamente con datos reiniciados.'
        };
    });
};

module.exports = {
    resetDocente
};