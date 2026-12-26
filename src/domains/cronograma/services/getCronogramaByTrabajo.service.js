const { consultarTrabajo } = require('./permisosEvidencia');
const { plazosVigentes } = require('./plazosVigentes');
const CronogramaActividad = require(
    '../../../../models/CronogramaActividad'
);

const getCronogramaByTrabajo = async (
    trabajoSocialId, actor
) => {
    await consultarTrabajo(trabajoSocialId, actor);
    const filas = await CronogramaActividad.findAll({
        where: {
            trabajo_social_id: trabajoSocialId
        }
    });
    return plazosVigentes(filas);
};

module.exports = {
    getCronogramaByTrabajo
};