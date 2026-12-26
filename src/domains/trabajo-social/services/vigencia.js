const { Op } = require('sequelize');
const Observacion = require('../../../../models/ObservacionTrabajoSocial');

const estadoVigente = () => ({ estado_plan_labor_social: { [Op.ne]: 'rechazado' } });
const grupoVigente = () => ({
  association: 'trabajoSocial', required: true, attributes: [], where: estadoVigente()
});
const TIPO_ARCHIVO = 'archivo_solicitud_rechazada';

async function estaArchivada(trabajoId, transaction) {
  return Boolean(await Observacion.findOne({
    where: { trabajo_id: trabajoId, tipo: TIPO_ARCHIVO }, attributes: ['id'], transaction
  }));
}

module.exports = { estadoVigente, grupoVigente, TIPO_ARCHIVO, estaArchivada };
