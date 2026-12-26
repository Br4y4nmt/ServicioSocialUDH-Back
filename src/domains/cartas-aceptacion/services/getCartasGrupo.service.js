const Trabajo = require('../../../../models/TrabajoSocialSeleccionado');
const CartaAceptacion = require('../../../../models/CartaAceptacion');
const listarGrupo = require('../../documentos/listarGrupo');

const getCartasGrupo = valor => listarGrupo(CartaAceptacion, valor, async trabajoId => {
  const trabajo = await Trabajo.findByPk(trabajoId, { attributes: ['estado_plan_labor_social'] });
  return trabajo && trabajo.estado_plan_labor_social !== 'rechazado';
});

module.exports = { getCartasGrupo };
