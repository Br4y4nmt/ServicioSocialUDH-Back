const { emitir } = require('../../documentos/emitir');
const CartaAceptacion = require('../../../../models/CartaAceptacion');
const { generarCartaAceptacionPdf } = require('./cartaAceptacionPdf.service');

const config = {
  modelo: CartaAceptacion,
  render: generarCartaAceptacionPdf,
  campo: 'carta_aceptacion_pdf',
  prefijo: 'carta_aceptacion',
  directorio: 'cartas_aceptacion',
  miembros: 'cartas_aceptacion',
  ruta: '/api/cartas-aceptacion/documentos-trabajo/',
  separador: '_',
  esCarta: true,
  requiereLabor: false,
  estado: 'estado_plan_labor_social',
  cambios: { estado_plan_labor_social: 'aceptado' },
  mensaje: 'Trabajo social aceptado y carta de aceptación generada correctamente',
  validar(trabajo, fallar) {
    if (!['pendiente', 'aceptado'].includes(trabajo.estado_plan_labor_social)) {
      fallar(409, 'No se puede aceptar el trabajo en su estado actual.');
    }
  },
};

const aceptarDesignacion = solicitud => emitir(config, solicitud);

module.exports = { aceptarDesignacion, config };
