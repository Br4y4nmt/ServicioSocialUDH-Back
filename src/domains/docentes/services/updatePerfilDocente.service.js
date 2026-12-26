const { Op } = require('sequelize');
const { conCuentaDocente } = require('./conCuentaDocente');
const Usuario = require('../../../../models/Usuario');

const updatePerfilDocente = async ({
    nombre_docente,
    celular,
    id_usuario,
    dni,
    archivoFirma
}) => {
    if (!dni || !/^\d{8}$/.test(dni)) {
        const error = new Error(
            'DNI inválido. Debe tener exactamente 8 dígitos.'
        );
        error.statusCode = 400;
        throw error;
    }

    if (!/^\d{9}$/.test(String(celular ?? ''))) {
        throw Object.assign(new Error('El celular debe tener 9 dígitos.'), { statusCode: 400 });
    }

    await conCuentaDocente({ id_usuario }, async (docente, usuario, transaction) => {
        const otroUsuario = await Usuario.findOne({
            transaction,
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

        await docente.save({ transaction });
        await usuario.update({
            dni,
            whatsapp: String(celular),
            primera_vez: false
        }, { transaction });
    }, archivoFirma);

    return {
        message: 'Docente actualizado correctamente'
    };
};

module.exports = {
    updatePerfilDocente
};