const IntegranteGrupo = require(
    '../../../../models/IntegranteGrupo'
);

const TrabajoSocialSeleccionado = require(
    '../../../../models/TrabajoSocialSeleccionado'
);

const getIntegrantesEstudianteActual = async (
    usuarioId
) => {
    if (!usuarioId) {
        const error = new Error(
            'Falta el ID del usuario'
        );

        error.statusCode = 400;
        throw error;
    }

    const trabajo =
        await TrabajoSocialSeleccionado.findOne({
            where: {
                usuario_id: usuarioId
            }
        });

    if (!trabajo) {
        return {
            integrantes: [],
            message:
                'Aún no tienes una solicitud registrada.'
        };
    }

    const integrantes =
        await IntegranteGrupo.findAll({
            where: {
                trabajo_social_id: trabajo.id
            },
            attributes: [
                'id_integrante',
                'nombre_completo',
                'codigo',
                'dni',
                'facultad',
                'programa_academico',
                'correo_institucional',
                'estado'
            ]
        });

    return {
        integrantes,
        message:
            integrantes.length === 0
                ? 'Aún no tienes integrantes registrados.'
                : null
    };
};

module.exports = {
    getIntegrantesEstudianteActual
};