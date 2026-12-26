const CartaTermino = require('../../../../models/CartaTermino');
const listarGrupo = require('../../documentos/listarGrupo');

const getCartasGrupo = valor => listarGrupo(CartaTermino, valor);

module.exports = { getCartasGrupo };
