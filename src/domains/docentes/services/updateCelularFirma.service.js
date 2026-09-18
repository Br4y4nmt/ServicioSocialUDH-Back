const { Op } = require('sequelize');
const path = require('path');
const fs = require('fs');

const Docentes = require('../../../../models/Docentes');

const updateCelularFirma = async (
    id_usuario,
    {
        celular,
        firma_digital
    }
) => {
    if (!celular || !/^\d{9}$/.test(celular)) {
        const error = new Error(
            'Celular inválido. Debe tener exactamente 9 dígitos.'
        );
        error.statusCode = 400;
        throw error;
    }

    const celularExistente = await Docentes.findOne({
        where: {
            celular,
            id_usuario: {
                [Op.ne]: id_usuario
            }
        }
    });

    if (celularExistente) {
        const error = new Error(
            'Ya existe un docente con este número de celular.'
        );
        error.statusCode = 409;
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

    docente.celular = celular;

    if (firma_digital) {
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

        docente.firma_digital = firma_digital;
    }

    await docente.save();

    return {
        message: 'Datos actualizados correctamente',
        docente
    };
};

module.exports = {
    updateCelularFirma
};