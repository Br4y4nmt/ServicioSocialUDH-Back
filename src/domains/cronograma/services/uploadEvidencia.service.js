const { modificar, fallo } = require('./permisosEvidencia');
const { entrega, diaPeru, correccion } = require('../utils/plazos');
const { eliminarEvidencia } = require('../utils/evidencia.util');

const Foto = require('../../../../models/EvidenciaActividad');

async function uploadEvidencia({ actividadId, actor, archivos }) {
  if (!archivos?.length || archivos.length > 3) throw fallo(400, 'Selecciona entre 1 y 3 fotos.');
  const nombres = archivos.map(f => f.filename);
  let anteriores = [];
  const resultado = await modificar(actividadId, actor, 'entregar', async (actividad, vigente, transaction) => {
    const ahora = new Date();
    const reenvio = actividad.estado === 'observado';
    if (reenvio) {
      if (!vigente.evidencias.length || !actividad.correccion_habilitada) {
        throw fallo(403, 'Primero debes habilitar la corrección de la evidencia observada.');
      }
      anteriores = vigente.evidencias;
    } else if (vigente.evidencias.length || actividad.estado === 'aprobado') {
      throw fallo(409, 'Ya existe una evidencia para esta actividad.');
    }
    const { inicio, limite } = reenvio ? correccion(vigente) : entrega(vigente);
    if (!inicio || !limite || ahora < inicio || ahora > limite) {
      throw fallo(400, reenvio ? 'El plazo de corrección no está disponible.' : 'La entrega está fuera del plazo permitido.');
    }
    actividad.fecha_fin = diaPeru(ahora);
    actividad.estado = 'pendiente';
    if (reenvio) await Foto.destroy({ where: { actividad_id: actividad.id }, transaction });
    await Foto.bulkCreate(nombres.map((archivo, i) => ({
      actividad_id: actividad.id, posicion: i + 1, archivo,
    })), { transaction });
    actividad.correccion_habilitada = false;
    return {
      message: reenvio ? 'Evidencia corregida enviada para revisión.' : 'Evidencia enviada para revisión.',
      filename: nombres[0], evidencias: nombres, fecha_fin: actividad.fecha_fin, estado: actividad.estado,
      correccion_habilitada: false, fecha_observacion: actividad.fecha_observacion,
      fecha_limite_reenvio: vigente.fecha_limite_reenvio,
    };
  });
  // El archivo anterior debe seguir disponible si la transacción falla.
  await Promise.all(anteriores.filter(f => !nombres.includes(f)).map(eliminarEvidencia));
  return resultado;
}
module.exports = { uploadEvidencia };
