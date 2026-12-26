const { permitir } = require('./permisosEvidencia');
const { plazosVigentes } = require('./plazosVigentes');
const { buscarMembresia } = require('../../integrantes/services/miGrupo.service');
const { estadoVigente } = require('../../trabajo-social/services/vigencia');
const CronogramaActividad = require(
    '../../../../models/CronogramaActividad'
);

const TrabajoSocialSeleccionado = require(
    '../../../../models/TrabajoSocialSeleccionado'
);

const getCronogramaByUsuario = async (
    usuarioId, actor
) => {
    const grupo = actor.rol === 'alumno' && await buscarMembresia(usuarioId);
    const trabajo = grupo ||
        await TrabajoSocialSeleccionado.findOne({
            where: {
                ...estadoVigente(),
                usuario_id: usuarioId,
            }
        });

    if (!trabajo) {
        const error = new Error(
            'No encontrado'
        );
        error.statusCode = 404;
        throw error;
    }

    await permitir(trabajo, actor, 'leer');
    const filas = await CronogramaActividad.findAll({
        where: {
            trabajo_social_id: trabajo.id
        }
    });
    return plazosVigentes(filas);
};

module.exports = {
    getCronogramaByUsuario
};