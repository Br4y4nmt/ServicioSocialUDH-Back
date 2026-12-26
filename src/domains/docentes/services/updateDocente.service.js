const { validarProgramaDocente } = require('./programaDocente');
const { Op } = require('sequelize');
const { conCuentaDocente } = require('./conCuentaDocente');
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
    await conCuentaDocente({ id_docente }, async (docente, usuario, transaction) => {
        if (programa_academico_id !== undefined || facultad_id !== undefined) {
            const programaId = programa_academico_id === undefined ? docente.programa_academico_id : programa_academico_id;
            await validarProgramaDocente(programaId, facultad_id, transaction);
        }
        if (email) {
            const usuarioExistente = await Usuario.findOne({
                transaction,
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
            programa_academico_id
        }, { transaction });

        if (email) await usuario.update({ email }, { transaction });
    });

    return {
        message: 'Docente y usuario actualizados correctamente'
    };
};

module.exports = {
    updateDocente
};