const { Op } = require('sequelize');
const Docentes = require('../../../../models/Docentes');
const Usuario = require('../../../../models/Usuario');

const updateDocente = async (
    id_docente,
    {
        nombre_docente,
        programa_academico_id,
        facultad_id,
        email
    }
) => {
    const docente = await Docentes.findByPk(id_docente);

    if (!docente) {
        const error = new Error('Docente no encontrado');
        error.statusCode = 404;
        throw error;
    }

    if (email) {
        const usuarioExistente = await Usuario.findOne({
            where: {
                email,
                id_usuario: {
                    [Op.ne]: docente.id_usuario
                }
            }
        });

        if (usuarioExistente) {
            const error = new Error(
                'El correo ya está registrado por otro usuario.'
            );
            error.statusCode = 409;
            throw error;
        }
    }

    await docente.update({
        nombre_docente,
        programa_academico_id,
        facultad_id,
        email
    });

    if (email && docente.id_usuario) {
        const usuario = await Usuario.findByPk(docente.id_usuario);

        if (usuario) {
            await usuario.update({
                email
            });
        }
    }

    return {
        message: 'Docente y usuario actualizados correctamente'
    };
};

module.exports = {
    updateDocente
};