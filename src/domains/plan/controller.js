const {
  previsualizarPlan: previsualizarPlanService,
} = require('./services/previsualizarPlan.service');

const {
  guardarPlan: guardarPlanService,
} = require('./services/guardarPlan.service');

const {
  corregirPlan: corregirPlanService,
} = require(
  './services/corregirPlan.service'
);

const {
  getObservacionPlan: getObservacionPlanService,
} = require(
  './services/getObservacionPlan.service'
);

// PREVISUALIZAR PLAN DE SERVICIO SOCIAL
const previsualizarPlanPdf = async (req, res) => {
  try {
    const usuarioId =
      req.user?.id ||
      req.user?.id_usuario;

    if (!usuarioId) {
      return res.status(401).json({
        message: 'Usuario no autenticado',
      });
    }

    const pdf = await previsualizarPlanService({
      usuarioId,
      body: req.body,
      file: req.file,
    });

    res.setHeader(
      'Content-Type',
      'application/pdf'
    );

    res.setHeader(
      'Content-Disposition',
      'inline; filename="PLAN-SERVICIO-SOCIAL-UDH.pdf"'
    );

    res.setHeader(
      'Content-Length',
      pdf.length
    );

    return res.send(pdf);
  } catch (error) {
    console.error(
      'Error al previsualizar plan social:',
      error
    );

    return res
      .status(error.status || 500)
      .json({
        message:
          error.message ||
          'Error al generar el plan de servicio social',
      });
  }
};

// GUARDAR PLAN DE SERVICIO SOCIAL
const guardarPlanPdf = async (req, res) => {
  try {
    const usuarioId =
      req.user?.id ||
      req.user?.id_usuario;

    if (!usuarioId) {
      return res.status(401).json({
        message: 'Usuario no autenticado',
      });
    }

    const resultado = await guardarPlanService({
      usuarioId,
      body: req.body,
      file: req.file,
    });

    return res.status(200).json(resultado);
  } catch (error) {
    console.error(
      'Error al guardar plan social:',
      error
    );

    return res
      .status(error.status || 500)
      .json({
        message:
          error.message ||
          'Error al guardar el plan de servicio social',
      });
  }
};

// CORREGIR PLAN DE SERVICIO SOCIAL
const corregirPlan = async (req, res) => {
  try {
    const resultado =
      await corregirPlanService(
        req.params.id, req.user.id
      );

    return res.status(200).json(resultado);
  } catch (error) {
    console.error(
      'Error al corregir plan:',
      error
    );

    return res.status(error.status || 500).json({
      message:
        error.message ||
        'Error interno del servidor',
    });
  }
};

// OBTENER OBSERVACIÓN DEL PLAN DE SERVICIO SOCIAL
const getObservacionPlan = async (
  req,
  res
) => {
  try {
    const resultado =
      await getObservacionPlanService({
        trabajoId: req.params.trabajoId,
        contexto: req.query.contexto,
        user: req.user,
      });

    return res.status(200).json(resultado);
  } catch (error) {
    console.error(
      'Error al obtener observación del plan:',
      error
    );

    return res
      .status(error.status || 500)
      .json({
        message:
          error.status
            ? error.message
            : 'Error interno al obtener la observación del plan.',
        ...(error.status
          ? {}
          : { error: error.message }),
      });
  }
};

module.exports = {
  previsualizarPlanPdf,
  guardarPlanPdf,
  corregirPlan,
  getObservacionPlan,
};