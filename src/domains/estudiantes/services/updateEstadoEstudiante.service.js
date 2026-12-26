const { incluirEstudiante, datosIntegrante } = require('../../integrantes/services/datosIntegrantes');
const Estudiantes = require(
    '../../../../models/Estudiantes'
);

const IntegranteGrupo = require(
    '../../../../models/IntegranteGrupo'
);

const updateEstadoEstudiante = async ({
    idEstudiante,
    idIntegrante,
    estado
}) => {
    const estadosValidos = [
        'ATENDIDO',
        'NO_ATENDIDO'
    ];

    const estadoFinal =
        String(estado || '')
            .toUpperCase()
            .trim();

    if (!estadosValidos.includes(estadoFinal)) {
        const error = new Error(
            'Estado inválido. Use: ATENDIDO o NO_ATENDIDO'
        );

        error.statusCode = 400;
        throw error;
    }

    if (idIntegrante) {
        const integrante =
            await IntegranteGrupo.findByPk(idIntegrante, {
                attributes: ['id_integrante', 'trabajo_social_id', 'estudiante_id', 'estado'],
                include: [incluirEstudiante({ detalle: true })]
            });

        if (!integrante || !await require('../../../../models/TrabajoSocialSeleccionado').findByPk(
            integrante.trabajo_social_id, { attributes: ['id'] }
        )) {
            const error = new Error(
                'Integrante no encontrado'
            );

            error.statusCode = 404;
            throw error;
        }

        const { correo_institucional } = datosIntegrante(integrante);
        await integrante.update({
            estado: estadoFinal
        });

        return {
            message:
                'Estado del integrante actualizado correctamente',
            integrante: {
                id_integrante:
                    integrante.id_integrante,
                trabajo_social_id:
                    integrante.trabajo_social_id,
                correo_institucional,
                estado:
                    integrante.estado
            }
        };
    }

    if (idEstudiante) {
        const estudiante =
            await Estudiantes.findByPk(idEstudiante, {
                attributes: ['id_estudiante', 'estado']
            });

        if (!estudiante) {
            const error = new Error(
                'Estudiante no encontrado'
            );

            error.statusCode = 404;
            throw error;
        }

        await estudiante.update({
            estado: estadoFinal
        });

        return {
            message:
                'Estado del estudiante actualizado correctamente',
            estudiante: {
                id_estudiante:
                    estudiante.id_estudiante,
                estado:
                    estudiante.estado
            }
        };
    }

    const error = new Error(
        'Debe enviar id_estudiante o id_integrante'
    );

    error.statusCode = 400;
    throw error;
};

module.exports = {
    updateEstadoEstudiante
};