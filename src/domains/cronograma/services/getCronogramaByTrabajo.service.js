const CronogramaActividad = require(
    '../../../../models/CronogramaActividad'
);

const getCronogramaByTrabajo = async (
    trabajoSocialId
) => {
    return await CronogramaActividad.findAll({
        where: {
            trabajo_social_id: trabajoSocialId
        }
    });
};

module.exports = {
    getCronogramaByTrabajo
};