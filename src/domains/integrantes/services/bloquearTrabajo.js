const Autorizacion = require('../../../../models/AutorizacionDosMeses');
const Borrador = require('../../../../models/BorradorPlan');
const { DOS_MESES } = require('../../plan/services/reglasPlan');
const Trabajo = require('../../../../models/TrabajoSocialSeleccionado');

function errorOperacion(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

// Las altas, bajas y conversiones deben serializarse sobre la misma fila.
async function bloquearTrabajo(id, tipoEsperado, transaction) {
  const trabajo = await Trabajo.findByPk(id, {
    transaction,
    lock: transaction.LOCK.UPDATE
  });
  if (!trabajo) throw errorOperacion(404, 'Trabajo social no encontrado.');
  if (trabajo.estado_plan_labor_social === 'rechazado') {
    throw errorOperacion(409, 'La solicitud fue rechazada. Sus integrantes se conservan como historial.');
  }
  if (trabajo.tipo_servicio_social !== tipoEsperado) {
    throw errorOperacion(409, 'La modalidad no coincide. Actualiza la lista de trabajos y vuelve a intentarlo.');
  }
  if (trabajo.estado_informe_final !== 'pendiente') {
    throw errorOperacion(409, 'Solo puedes modificar el grupo mientras el informe final esté pendiente.');
  }
  if (trabajo.archivo_plan_social || trabajo.conformidad_plan_social) {
    const envio = await Borrador.findByPk(id, { attributes: ['campos'], transaction });
    if (envio?.campos?.periodoEstimado === DOS_MESES) {
      throw errorOperacion(409, 'El plan presentado con plazo de dos meses no permite cambiar sus integrantes.');
    }
  }
  // La baja de la autorización se revierte si la modificación del grupo falla.
  await Autorizacion.update({ vigente: false }, { where: { trabajo_social_id: id, vigente: true }, transaction });
  return trabajo;
}

module.exports = { bloquearTrabajo, errorOperacion };
