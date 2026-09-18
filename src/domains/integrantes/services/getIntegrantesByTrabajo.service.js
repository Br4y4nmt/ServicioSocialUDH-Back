const IntegranteGrupo = require(
    '../../../../models/IntegranteGrupo'
);

const getIntegrantesByTrabajo = async (
    trabajoSocialId
) => {
    const idTrabajo = Number(
        trabajoSocialId
    );

    if (
        !Number.isInteger(idTrabajo) ||
        idTrabajo <= 0
    ) {
        const error = new Error(
            'ID de trabajo social inválido'
        );

        error.statusCode = 400;
        throw error;
    }

    const integrantes =
        await IntegranteGrupo.findAll({
            where: {
                trabajo_social_id: idTrabajo
            },
            attributes: [
                'id_integrante',
                'trabajo_social_id',
                [
                    'correo_institucional',
                    'correo'
                ],
                [
                    'nombre_completo',
                    'nombre'
                ],
                'codigo',
                'dni',
                'facultad',
                'programa_academico',
                'estado'
            ],
            order: [
                [
                    'id_integrante',
                    'ASC'
                ]
            ]
        });

    if (!integrantes.length) {
        const error = new Error(
            'No hay integrantes registrados'
        );

        error.statusCode = 404;
        throw error;
    }

    return integrantes;
};

module.exports = {
    getIntegrantesByTrabajo
};