const CronogramaActividad = require(
    '../../../../models/CronogramaActividad'
);

const TrabajoSocialSeleccionado = require(
    '../../../../models/TrabajoSocialSeleccionado'
);

const getCronogramaByUsuario = async (
    usuarioId
) => {
    const trabajo =
        await TrabajoSocialSeleccionado.findOne({
            where: {
                usuario_id: usuarioId
            }
        });

    if (!trabajo) {
        const error = new Error(
            'No encontrado'
        );
        error.statusCode = 404;
        throw error;
    }

    return await CronogramaActividad.findAll({
        where: {
            trabajo_social_id: trabajo.id
        }
    });
};

module.exports = {
    getCronogramaByUsuario
};