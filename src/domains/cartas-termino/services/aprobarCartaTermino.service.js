const { emitir } = require('../../documentos/emitir');
const CartaTermino = require('../../../../models/CartaTermino');
const { generarCartaTerminoPdf } = require('./cartaTerminoPdf.service');

const config = {
  modelo: CartaTermino,
  render: generarCartaTerminoPdf,
  campo: 'carta_termino_pdf',
  prefijo: 'carta_termino',
  directorio: 'cartas_termino',
  miembros: 'cartas_termino_integrantes',
  ruta: '/api/cartas-termino/documento-termino/',
  separador: '?codigo=',
  esCarta: true,
  requiereLabor: true,
  estado: 'solicitud_termino',
  cambios: { solicitud_termino: 'aprobada' },
  mensaje: 'Carta de término aprobada y generada correctamente',
  validar(trabajo, fallar) {
    if (!['solicitada', 'aprobada'].includes(trabajo.solicitud_termino)) {
      fallar(409, 'No hay una solicitud de término pendiente.');
    }
  },
};

async function aprobarCartaTermino(solicitud) {
  const resultado = await emitir(config, solicitud);
  return { ...resultado, estado: resultado.solicitud_termino };
}

module.exports = { aprobarCartaTermino, config };
