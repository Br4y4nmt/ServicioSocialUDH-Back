const { Op } = require('sequelize');
const path = require('path');
const fs = require('fs');

const sequelize = require('../../../../config/database');
const Docentes = require('../../../../models/Docentes');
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
    const transaction = await sequelize.transaction();

    try {
        const docente = await Docentes.findByPk(
            id_docente,
            {
                transaction
            }
        );

        if (!docente) {
            const error = new Error('Docente no encontrado');
            error.statusCode = 404;
            throw error;
        }

        if (!email || !facultad || !programa_academico_id) {
            const error = new Error(
                'Los campos email, facultad y programa_academico_id son obligatorios'
            );
            error.statusCode = 400;
            throw error;
        }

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

        const docenteConCorreo = await Docentes.findOne({
            where: {
                email,
                id_docente: {
                    [Op.ne]: id_docente
                }
            },
            transaction
        });

        if (docenteConCorreo) {
            const error = new Error(
                'El correo ya está registrado por otro docente.'
            );
            error.statusCode = 409;
            throw error;
        }

        if (docente.firma_digital) {
            const firmaPath = path.join(
                process.cwd(),
                'uploads',
                'firmas',
                docente.firma_digital
            );

            if (fs.existsSync(firmaPath)) {
                fs.unlinkSync(firmaPath);
            }
        }

        await docente.update(
            {
                nombre_docente: nombre_docente ?? null,
                email,
                facultad_id: facultad,
                programa_academico_id,
                dni: null,
                celular: '',
                firma_digital: null
            },
            {
                transaction
            }
        );

        const usuario = await Usuario.findByPk(
            docente.id_usuario,
            {
                transaction
            }
        );

        if (!usuario) {
            const error = new Error(
                'Usuario asociado no encontrado'
            );
            error.statusCode = 404;
            throw error;
        }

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

        await transaction.commit();

        return {
            message: 'Docente y usuario actualizados correctamente con datos reiniciados.'
        };
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
};

module.exports = {
    resetDocente
};