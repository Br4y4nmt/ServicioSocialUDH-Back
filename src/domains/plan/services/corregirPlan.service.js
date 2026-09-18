const fs = require('fs');
const path = require('path');

const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);
const SystemConfig = require(
  '../../../../models/SystemConfig'
);

const crearError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const corregirPlan = async (trabajoId) => {
  const config =
    await SystemConfig.findByPk(1);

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

  const trabajo =
    await TrabajoSocialSeleccionado.findByPk(
      trabajoId
    );

  if (!trabajo) {
    throw crearError(
      404,
      'Trabajo social no encontrado'
    );
  }

  if (
    trabajo.conformidad_plan_social !==
    'rechazado'
  ) {
    throw crearError(
      400,
      'El plan no está rechazado'
    );
  }

  if (trabajo.archivo_plan_social) {
    const rutaArchivo = path.join(
      __dirname,
      '../../../../uploads/planes_labor_social',
      trabajo.archivo_plan_social
    );

    try {
      if (fs.existsSync(rutaArchivo)) {
        await fs.promises.unlink(rutaArchivo);
      }
    } catch (error) {
      console.error(
        'Error al eliminar archivo_plan_social:',
        error
      );
    }
  }

  await trabajo.update({
    conformidad_plan_social: null,
    archivo_plan_social: null,
  });

  return {
    message:
      'Estado restablecido correctamente',
  };
};

module.exports = {
  corregirPlan,
};