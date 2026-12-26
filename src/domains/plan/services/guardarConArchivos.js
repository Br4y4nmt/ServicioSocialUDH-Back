const fs = require('node:fs/promises');
const sequelize = require('../../../../config/database');
const Trabajo = require('../../../../models/TrabajoSocialSeleccionado');
const Borrador = require('../../../../models/BorradorPlan');
const Actividad = require('../../../../models/CronogramaActividad');

async function escribirPdf(ruta, buffer, archivos, mode = 0o600) {
  const destino = await fs.open(ruta, 'wx', mode);
  archivos.creados.push(ruta);
  try {
    await destino.writeFile(buffer);
    await destino.sync();
  } finally {
    await destino.close();
  }
}

async function comprobar(id, archivos) {
  // Cada convenio nuevo tiene un UUID exclusivo de este intento.
  if (!archivos.nuevo) return false;
  const borrador = await Borrador.findByPk(id, { useMaster: true });
  if (borrador?.archivo_convenio !== archivos.nuevo) return false;
  if (!archivos.plan) return true;

  const trabajo = await Trabajo.findByPk(id, { useMaster: true });
  if (trabajo?.archivo_plan_social !== archivos.plan) return false;
  const cantidad = await Actividad.count({ where: { trabajo_social_id: id }, useMaster: true });
  return cantidad === archivos.cantidad;
}

async function guardarConArchivos(id, operar) {
  const archivos = { creados: [] };
  let resultado;
  let confirmando = false;
  try {
    await sequelize.transaction(async transaction => {
      resultado = await operar(transaction, archivos);
      confirmando = true;
    });
  } catch (error) {
    if (!confirmando) {
      for (const ruta of archivos.creados) {
        await fs.unlink(ruta).catch(e => {
          if (e.code !== 'ENOENT') console.error('PDF no publicado pendiente de limpieza', id, e.code);
        });
      }
      throw error;
    }

    // Si COMMIT perdió la conexión, un rollback o un borrado podrían destruir un envío válido.
    const confirmado = await comprobar(id, archivos).catch(() => false);
    if (!confirmado) {
      console.error('Plan pendiente de verificación', id, archivos.plan, archivos.nuevo, error.name);
      throw Object.assign(new Error('No se pudo confirmar el guardado. Recarga el plan y revisa su estado antes de reintentar.'), { status: 503 });
    }
  }
  return { resultado, anterior: archivos.anterior };
}

module.exports = { guardarConArchivos, escribirPdf };
