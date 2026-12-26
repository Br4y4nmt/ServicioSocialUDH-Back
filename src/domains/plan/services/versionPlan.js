const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { leerPdf } = require('../../documentos/validaciones');
const { obtenerDatosPlan } = require('./prepararPlan');
const { generarPlanServicioSocialPdf } = require('./planPdf.service');

const planes = path.resolve(__dirname, '../../../../uploads/planes_labor_social');

function rutaPlan(nombre) {
  if (!nombre || path.basename(nombre) !== nombre || !/\.pdf$/i.test(nombre)) {
    throw Object.assign(new Error('No se encontró la versión del plan.'), { status: 404 });
  }
  return path.join(planes, nombre);
}

async function crearVersion(trabajo, campos, actividades, convenio) {
  await leerPdf(rutaPlan(trabajo.archivo_plan_social));
  const { data } = await obtenerDatosPlan(trabajo.usuario_id, campos, trabajo.id);
  const pdf = await generarPlanServicioSocialPdf({
    ...data, actividades, anio: data.fechaPresentacion.slice(0, 4),
  }, [convenio]);
  const nombre = 'plan_servicio_social_' + trabajo.id + '_' + randomUUID() + '.pdf';
  return { nombre, pdf };
}

module.exports = { crearVersion, rutaPlan };
