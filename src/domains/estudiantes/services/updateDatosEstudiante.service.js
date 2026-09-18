const Estudiantes = require(
    '../../../../models/Estudiantes'
);

const Usuario = require(
    '../../../../models/Usuario'
);

const updateDatosEstudiante = async ({
    usuarioId,
    celular,
    sede,
    modalidad
}) => {
    const estudiante =
        await Estudiantes.findOne({
            where: {
                id_usuario: usuarioId
            }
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

    const camposActualizados = {};

    if (celular) {
        camposActualizados.celular =
            celular;
    }

    if (sede !== undefined) {
        camposActualizados.sede =
            sede;
    }

    if (modalidad !== undefined) {
        camposActualizados.modalidad =
            modalidad.toUpperCase();
    }

    await estudiante.update(
        camposActualizados
    );

    const usuario =
        await Usuario.findByPk(
            usuarioId
        );

    if (
        usuario &&
        usuario.primera_vez === true
    ) {
        usuario.primera_vez = false;

        await usuario.save({
            fields: [
                'primera_vez'
            ]
        });
    }

    return {
        message:
            'Datos actualizados correctamente'
    };
};

module.exports = {
    updateDatosEstudiante
};