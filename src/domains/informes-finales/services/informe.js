const path = require('node:path');
const Trabajo = require('../../../../models/TrabajoSocialSeleccionado');

const carpeta = path.resolve(__dirname, '../../../../uploads/informes_finales');
const fallo = (status, message) => Object.assign(new Error(message), { status });

async function cargarTrabajo(id, transaction) {
  if (!Number.isSafeInteger(Number(id)) || Number(id) < 1) throw fallo(400, 'Trabajo inválido.');
  const trabajo = await Trabajo.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
  if (!trabajo) throw fallo(404, 'Trabajo social no encontrado.');
  if (!trabajo.carta_termino_pdf || trabajo.solicitud_termino !== 'aprobada') {
    throw fallo(409, 'Se requiere una solicitud aprobada y una carta de término.');
  }
  if (trabajo.certificado_final) throw fallo(409, 'El trabajo ya tiene certificado final.');
  return trabajo;
}

module.exports = { carpeta, fallo, cargarTrabajo };
