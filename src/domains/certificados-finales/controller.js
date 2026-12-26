const { enviarPdf } = require('../documentos/validaciones');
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
      usuarioId: req.user.id || req.user.id_usuario,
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

    return await enviarPdf(res, rutaPDF, 'Certificado_Final.pdf');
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