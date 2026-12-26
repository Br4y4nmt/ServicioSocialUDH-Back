const { emitir } = require('../../documentos/emitir');
const CertificadoFinalMiembro = require('../../../../models/CertificadoFinalMiembro');
const { generarCertificadoFinalPdf } = require('./certificadoFinalPdf.service');

const config = {
  modelo: CertificadoFinalMiembro,
  render: generarCertificadoFinalPdf,
  campo: 'certificado_final',
  prefijo: 'certificado_final',
  directorio: 'certificados_finales',
  miembros: 'certificados_finales_miembros',
  ruta: '/api/certificados-final/documento-certificado-final/',
  separador: '?codigo=',
  esCarta: false,
  requiereLabor: false,
  estado: 'estado_informe_final',
  cambios: {  },
  mensaje: 'Certificado final generado correctamente',
  validar(trabajo, fallar) {
    if (trabajo.estado_informe_final !== 'aprobado') {
      fallar(409, 'El informe final debe estar aprobado antes de generar el certificado.');
    }
  },
};

const generarCertificadoFinal = solicitud => emitir(config, solicitud);

module.exports = { generarCertificadoFinal, config };
