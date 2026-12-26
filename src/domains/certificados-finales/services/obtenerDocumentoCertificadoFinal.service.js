const buscarDocumentoMiembro = require('../../documentos/buscarDocumentoMiembro');
const path = require('path');

const TrabajoSocialSeleccionado = require('../../../../models/TrabajoSocialSeleccionado');
const CertificadoFinalMiembro = require('../../../../models/CertificadoFinalMiembro');

const crearError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const obtenerDocumentoCertificadoFinal = async ({
  trabajoId,
  codigo,
}) => {
  let rutaPDF;

  if (codigo) {
    const registro = await buscarDocumentoMiembro(CertificadoFinalMiembro, trabajoId, codigo);

    if (!registro?.nombre_archivo_pdf) {
      throw crearError(
        404,
        'Certificado del integrante no encontrado'
      );
    }

    rutaPDF = path.join(
      __dirname,
      '../../../../uploads/certificados_finales_miembros',
      path.basename(registro.nombre_archivo_pdf)
    );
  } else {
    const trabajo = await TrabajoSocialSeleccionado.findByPk(
      trabajoId
    );

    if (!trabajo?.certificado_final) {
      throw crearError(
        404,
        'Certificado principal no encontrado'
      );
    }

    rutaPDF = path.join(
      __dirname,
      '../../../../uploads/certificados_finales',
      path.basename(trabajo.certificado_final)
    );
  }

  return rutaPDF;
};

module.exports = {
  obtenerDocumentoCertificadoFinal,
};