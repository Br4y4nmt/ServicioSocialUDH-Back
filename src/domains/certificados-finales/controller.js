const {
  getCertificadosGrupo: getCertificadosGrupoService,
} = require('./services/getCertificadosGrupo.service');

const {
  generarCertificadoFinal: generarCertificadoFinalService,
} = require('./services/generarCertificadoFinal.service');

const {
  obtenerDocumentoCertificadoFinal: obtenerDocumentoCertificadoFinalService,
} = require('./services/obtenerDocumentoCertificadoFinal.service');

const obtenerBaseUrl = () => {
  const baseUrl = process.env.BASE_URL?.replace(/\/+$/, '');

  if (!baseUrl) {
    throw new Error('BASE_URL no está configurada en el archivo .env');
  }

  return baseUrl;
};

// OBTENER CERTIFICADOS FINALES DEL GRUPO
const getCertificadosGrupo = async (req, res) => {
  try {
    const resultado = await getCertificadosGrupoService(
      req.params.trabajo_id
    );

    return res.status(200).json(resultado);
  } catch (error) {
    console.error(
      'Error al obtener certificados del grupo:',
      error
    );

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        error: error.message,
      });
    }

    return res.status(500).json({
      error: 'Error del servidor',
    });
  }
};

// GENERAR CERTIFICADO FINAL
const generarCertificadoFinal = async (req, res) => {
  try {
    const resultado = await generarCertificadoFinalService({
      trabajoId: req.params.id,
      baseUrl: obtenerBaseUrl(),
    });

    return res.status(200).json(resultado);
  } catch (error) {
    console.error(
      'Error al generar certificado final:',
      error
    );

    return res.status(error.status || 500).json({
      message:
        error.message ||
        'Error al generar el certificado final',
    });
  }
};

// OBTENER DOCUMENTO PDF DEL CERTIFICADO FINAL
const obtenerDocumentoCertificadoFinal = async (req, res) => {
  try {
    const trabajoId = req.params.id;
    const { codigo } = req.query;

    const rutaPDF = await obtenerDocumentoCertificadoFinalService({
      trabajoId,
      codigo,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      'inline; filename="Certificado_Final.pdf"'
    );

    return res.sendFile(rutaPDF);
  } catch (error) {
    console.error('Error al servir certificado final:', error);

    return res.status(error.status || 500).json({
      message:
        error.message ||
        'Error interno al servir certificado final',
    });
  }
};

module.exports = {
  getCertificadosGrupo,
  generarCertificadoFinal,
  obtenerDocumentoCertificadoFinal,
};