const Labor = require('../../../../models/LaboresSociales');

const error = (message, extra = {}) => Object.assign(new Error(message), { status: 400, statusCode: 400, extra });
const TOPE = 11;

function validarLimites(minimo, maximo) {
  if (!Number.isInteger(minimo) || !Number.isInteger(maximo) ||
      minimo < 2 || maximo > TOPE || minimo > maximo) {
    throw error('Ingresa límites enteros entre 2 y 11. El mínimo no puede superar el máximo.');
  }
}

async function limitesLabor(laborId, transaction) {
  if (!Number.isSafeInteger(Number(laborId)) || Number(laborId) < 1) throw error('Selecciona un servicio social.');
  const labor = await Labor.findByPk(laborId, {
    attributes: ['min_integrantes', 'max_integrantes', 'linea_accion_id'], transaction,
    ...(transaction && { lock: transaction.LOCK.SHARE })
  });
  if (!labor) throw error('Servicio social no encontrado.');
  return labor;
}

async function validarCupo(laborId, total, transaction, lineaId, exigirMinimo = true) {
  const labor = await limitesLabor(laborId, transaction);
  if (lineaId != null && Number(lineaId) !== labor.linea_accion_id) {
    throw error('Selecciona un servicio válido para la línea de acción.');
  }
  const { min_integrantes: minimo, max_integrantes: maximo } = labor;
  const limites = { min_integrantes: minimo, max_integrantes: maximo };
  if (exigirMinimo && total < minimo) {
    throw error(`Este servicio requiere al menos ${minimo} estudiantes, incluido el responsable.`, limites);
  }
  if (total > maximo) {
    throw error(`Este servicio admite hasta ${maximo} estudiantes, incluido el responsable.`, limites);
  }
  return limites;
}

module.exports = { validarLimites, limitesLabor, validarCupo, TOPE };
