const { enviarPdf } = require('../documentos/validaciones');
const {
  getCartasGrupo: getCartasGrupoService,
} = require('./services/getCartasGrupo.service');

const {
  aprobarCartaTermino: aprobarCartaTerminoService,
} = require('./services/aprobarCartaTermino.service');

const {
  obtenerBaseUrl,
} = require('./utils/cartaTermino.utils');

const {
  solicitarCartaTermino: solicitarCartaTerminoService,
} = require(
  './services/solicitarCartaTermino.service'
);

const {
  responderCartaTermino: responderCartaTerminoService,
} = require(
  './services/responderCartaTermino.service'
);

const {
  obtenerDocumentoCartaTermino:
    obtenerDocumentoCartaTerminoService,
} = require(
  './services/obtenerDocumentoCartaTermino.service'
);

// OBTENER CARTAS DE TÉRMINO DEL GRUPO
const getCartasGrupo = async (req, res) => {
  try {
    const resultado = await getCartasGrupoService(
      req.params.trabajo_id
    );

    return res.status(200).json(resultado);
  } catch (error) {
    console.error(
      'Error al obtener cartas del grupo:',
      error
    );

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        message: error.message,
      });
    }

    return res.status(500).json({
      message: 'Error del servidor',
    });
  }
};

// APROBAR CARTA DE TÉRMINO
const aprobarCartaTermino = async (req, res) => {
  try {
    const resultado = await aprobarCartaTerminoService({
      trabajoId: req.params.id,
      usuarioId: req.user?.id || req.user?.id_usuario,
      baseUrl: obtenerBaseUrl(),
    });

    return res.status(200).json(resultado);
  } catch (error) {
    console.error(
      'Error al aprobar carta de término:',
      error
    );

    return res.status(error.status || 500).json({
      message:
        error.message ||
        'Error al aprobar la carta de término',
    });
  }
};

// OBTENER DOCUMENTO DE CARTA DE TÉRMINO
const obtenerDocumentoCartaTermino = async (req, res) => {
  try {
    const rutaPDF =
      await obtenerDocumentoCartaTerminoService({
        trabajoId: req.params.id,
        codigo: req.query.codigo,
      });

    return await enviarPdf(res, rutaPDF, 'carta_termino.pdf');
  } catch (error) {
    console.error(
      'Error al servir carta de término:',
      error
    );

    return res.status(error.status || 500).json({
      message:
        error.message ||
        'Error interno al servir PDF',
    });
  }
};

// SOLICITAR CARTA DE TÉRMINO
const solicitarCartaTermino = async (
  req,
  res
) => {
  try {
    const resultado =
      await solicitarCartaTerminoService(
        req.params.id, req.user.id || req.user.id_usuario
      );

    return res.status(200).json(resultado);
  } catch (error) {
    console.error(
      'Error al solicitar carta de término:',
      error
    );

    return res.status(error.status || 500).json({
      message:
        error.message ||
        'Error al procesar la solicitud',
    });
  }
};

// RESPONDER SOLICITUD DE CARTA DE TÉRMINO
const responderCartaTermino = async (
  req,
  res
) => {
  try {
    if (req.body.solicitud_termino === 'aprobada') return aprobarCartaTermino(req, res);
    const resultado =
      await responderCartaTerminoService({
        usuarioId: req.user?.id || req.user?.id_usuario,
        trabajoId: req.params.id,
        solicitudTermino:
          req.body.solicitud_termino,
      });

    return res.status(200).json(resultado);
  } catch (error) {
    console.error(
      'Error al actualizar solicitud de término:',
      error
    );

    return res.status(error.status || 500).json({
      message:
        error.message ||
        'Error al actualizar estado de la solicitud',
    });
  }
};

module.exports = {
  getCartasGrupo,
  aprobarCartaTermino,
  solicitarCartaTermino,
  responderCartaTermino,
  obtenerDocumentoCartaTermino,
};