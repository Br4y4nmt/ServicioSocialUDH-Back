const fs = require('node:fs/promises');
const path = require('node:path');
const Observacion = require('../../../../models/ObservacionTrabajoSocial');
const carpeta = path.resolve(__dirname, '../../../../privado/planes_observados');

function ultimaObservacion(id, transaction) {
  return Observacion.findOne({
    where: { trabajo_id: id, tipo: 'conformidad' },
    order: [['createdAt', 'DESC'], ['id', 'DESC']], transaction,
  });
}

function rutaObservado(id, observacionId) {
  if (!Number.isSafeInteger(Number(id)) || !Number.isSafeInteger(Number(observacionId))) {
    throw new Error('Identificador de plan incorrecto');
  }
  return path.join(carpeta, Number(id) + '-' + Number(observacionId) + '.pdf');
}

async function archivar(trabajo, nota, transaction) {
  const nombre = trabajo.archivo_plan_social;
  if (!nombre || !nota) return;
  const origen = path.resolve(__dirname, '../../../../uploads/planes_labor_social', path.basename(nombre));
  const destino = rutaObservado(trabajo.id, nota.id);
  await fs.mkdir(carpeta, { recursive: true });
  try {
    await fs.copyFile(origen, destino);
  } catch (error) {
    if (error.code === 'ENOENT') return;
    throw error;
  }
  transaction.afterCommit(async () => {
    try { await fs.unlink(origen); }
    catch (error) { if (error.code !== 'ENOENT') console.error('No se pudo retirar el plan observado', error.code); }
  });
}

module.exports = { archivar, ultimaObservacion, rutaObservado };
