const SystemConfig = require('../../../../models/SystemConfig');

const {
  generarPlanServicioSocialPdf,
} = require('./planPdf.service');

const { prepararPlan, crearError } = require('./prepararPlan');

const previsualizarPlan = async ({
  usuarioId,
  body,
  file,
}) => {
  const config = await SystemConfig.findByPk(1);

  if (!config) {
    throw crearError(
      500,
      'Configuración del sistema no encontrada'
    );
  }

  if (
    Number(
      config.subida_plan_servicio_social_habilitada
    ) !== 1
  ) {
    throw crearError(
      403,
      'La subida del plan social está deshabilitada actualmente'
    );
  }

  const { data, anexoPdf, actividadesValidadas } = await prepararPlan(usuarioId, body, file);
  const pdf =
    await generarPlanServicioSocialPdf(
      {
        ...data,
        actividades:
          actividadesValidadas,
      },
      [anexoPdf]
    );

  return pdf;
};

module.exports = {
  previsualizarPlan,
};