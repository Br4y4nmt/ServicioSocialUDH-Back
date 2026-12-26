const { Usuario } = require('../../../../models');
const { Op } = require('sequelize');
const { incluirProgramaDocente, datosDocente } = require('./programaDocente');
const { conCuentaDocente } = require('./conCuentaDocente');

const updateCelularFirma = async (id_usuario, { celular, archivoFirma }) => {
    if (!celular || !/^\d{9}$/.test(celular)) {
        const error = new Error('Celular inválido. Debe tener exactamente 9 dígitos.');
        error.statusCode = 400;
        throw error;
    }

    return conCuentaDocente({ id_usuario }, async (docente, usuario, transaction) => {
        const existente = await Usuario.findOne({
            attributes: ['id_usuario'],
            include: [{ association: 'perfilDocente', attributes: [], required: true }],
            where: { whatsapp: String(celular), id_usuario: { [Op.ne]: id_usuario } },
            transaction
        });
        if (existente) {
            const error = new Error('Ya existe un docente con este número de celular.');
            error.statusCode = 409;
            throw error;
        }

        await usuario.update({ whatsapp: String(celular) }, { transaction });
        await docente.save({ transaction });
        await docente.reload({ transaction, include: [incluirProgramaDocente()] });
        return { message: 'Datos actualizados correctamente', docente: { ...datosDocente(docente), email: usuario.email, dni: usuario.dni, celular: usuario.whatsapp } };
    }, archivoFirma);
};

module.exports = { updateCelularFirma };
