const { modificar, fallo } = require('./permisosEvidencia');
const { entrega, diaPeru, correccion } = require('../utils/plazos');
const { eliminarEvidencia } = require('../utils/evidencia.util');

async function uploadEvidencia({ actividadId, actor, archivo }) {
  if (!archivo?.filename) throw fallo(400, 'Debes seleccionar una evidencia.');
  let anterior;
  const resultado = await modificar(actividadId, actor, 'entregar', (actividad, vigente) => {
    const ahora = new Date();
    const reenvio = actividad.estado === 'observado';
    if (reenvio) {
      if (!actividad.evidencia || !actividad.correccion_habilitada) {
        throw fallo(403, 'Primero debes habilitar la corrección de la evidencia observada.');
      }
      anterior = actividad.evidencia;
    } else if (actividad.evidencia || actividad.estado === 'aprobado') {
      throw fallo(409, 'Ya existe una evidencia para esta actividad.');
    }
    const { inicio, limite } = reenvio ? correccion(vigente) : entrega(vigente);
    if (!inicio || !limite || ahora < inicio || ahora > limite) {
      throw fallo(400, reenvio ? 'El plazo de corrección no está disponible.' : 'La entrega está fuera del plazo permitido.');
    }
    actividad.fecha_fin = diaPeru(ahora);
    actividad.estado = 'pendiente';
    actividad.evidencia = archivo.filename;
    actividad.correccion_habilitada = false;
    return {
      message: reenvio ? 'Evidencia corregida enviada para revisión.' : 'Evidencia enviada para revisión.',
      filename: actividad.evidencia, fecha_fin: actividad.fecha_fin, estado: actividad.estado,
      correccion_habilitada: false, fecha_observacion: actividad.fecha_observacion,
      fecha_limite_reenvio: vigente.fecha_limite_reenvio,
    };
  });
  // El archivo anterior debe seguir disponible si la transacción falla.
  if (anterior && anterior !== archivo.filename) await eliminarEvidencia(anterior);
  return resultado;
}
module.exports = { uploadEvidencia };
