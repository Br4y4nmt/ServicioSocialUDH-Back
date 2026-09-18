const fs = require('fs/promises');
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
    const registro = await CertificadoFinalMiembro.findOne({
      where: {
        trabajo_id: trabajoId,
        codigo_universitario: codigo,
      },
    });

    if (!registro?.nombre_archivo_pdf) {
      throw crearError(
        404,
        'Certificado del integrante no encontrado'
      );
    }

    rutaPDF = path.join(
      __dirname,
      '../../../../uploads/certificados_finales_miembros',
      registro.nombre_archivo_pdf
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
      trabajo.certificado_final
    );
  }

  try {
    await fs.access(rutaPDF);
  } catch {
    throw crearError(
      404,
      'Archivo PDF no existe en el servidor'
    );
  }

  return rutaPDF;
};

module.exports = {
  obtenerDocumentoCertificadoFinal,
};