const { incluirEstudiante, datosIntegrante } = require('./datosIntegrantes');
const { getTrabajoSocialByUsuario } = require('../../trabajo-social/services/getTrabajoSocialByUsuario.service');
const IntegranteGrupo = require(
    '../../../../models/IntegranteGrupo'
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

    const trabajo = await getTrabajoSocialByUsuario(usuarioId);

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
            include: [incluirEstudiante({ detalle: true })],
            attributes: ['estudiante_id', 'id_integrante', 'estado']
        });

    return {
        integrantes: integrantes.map(datosIntegrante),
        message:
            integrantes.length === 0
                ? 'Aún no tienes integrantes registrados.'
                : null
    };
};

module.exports = {
    getIntegrantesEstudianteActual
};