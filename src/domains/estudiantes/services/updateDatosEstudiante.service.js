const Estudiantes = require(
    '../../../../models/Estudiantes'
);

const Usuario = require(
    '../../../../models/Usuario'
);

const updateDatosEstudiante = async ({
    esAlumno,
    usuarioId,
    celular,
    sede,
    modalidad
}) => Usuario.sequelize.transaction(async transaction => {
    const usuario = await Usuario.findByPk(usuarioId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!usuario) throw Object.assign(new Error('Usuario no encontrado'), { statusCode: 404 });
    const estudiante =
        await Estudiantes.findOne({
            where: {
                id_usuario: usuarioId
            }, attributes: ['id_estudiante', 'sede', 'modalidad'], transaction, lock: transaction.LOCK.UPDATE
        });

    if (!estudiante) {
        const error = new Error(
            'Estudiante no encontrado'
        );
        error.statusCode = 404;
        throw error;
    }

    if (
        sede &&
        ![
            'HUÁNUCO',
            'LEONCIO PRADO'
        ].includes(sede)
    ) {
        const error = new Error(
            'Sede inválida'
        );
        error.statusCode = 400;
        throw error;
    }

    if (
        modalidad &&
        ![
            'PRESENCIAL',
            'SEMI-PRESENCIAL'
        ].includes(modalidad)
    ) {
        const error = new Error(
            'Modalidad inválida'
        );
        error.statusCode = 400;
        throw error;
    }

    if (celular !== undefined && !/^\d{9}$/.test(String(celular))) {
        throw Object.assign(new Error('Ingresa un número de WhatsApp de 9 dígitos.'), { statusCode: 400 });
    }
    if (esAlumno && await require('../../integrantes/services/miGrupo.service').buscarMembresia(usuarioId, transaction)) {
        if (!usuario.primera_vez && usuario.whatsapp) {
            throw Object.assign(new Error('El perfil del integrante ya está completo.'), { statusCode: 403 });
        }
        if (!celular || !sede || !modalidad) {
            throw Object.assign(new Error('Completa WhatsApp, sede y modalidad.'), { statusCode: 400 });
        }
    }
    const camposActualizados = {};

    if (celular) {
        usuario.whatsapp = String(celular);
    }

    if (sede !== undefined) {
        camposActualizados.sede =
            sede;
    }

    if (modalidad !== undefined) {
        camposActualizados.modalidad =
            modalidad.toUpperCase();
    }

    if (Object.keys(camposActualizados).length) {
        await estudiante.update(camposActualizados, { transaction });
    }
    if (esAlumno && usuario.whatsapp && estudiante.sede && estudiante.modalidad) {
        usuario.primera_vez = false;
    }
    await usuario.save({ fields: ['whatsapp', 'primera_vez'], transaction });
    return {
        message:
            'Datos actualizados correctamente'
    };
});

module.exports = {
    updateDatosEstudiante
};