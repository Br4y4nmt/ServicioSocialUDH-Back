const { modificar, fallo } = require('./permisosEvidencia');
const { vencimientoCorreccion } = require('../utils/plazos');

async function updateObservacion(id, texto, actor) {
  if (typeof texto !== 'string' || !texto.trim() || Buffer.byteLength(texto.trim()) > 65535) {
    throw fallo(400, 'Ingresa una observación válida.');
  }
  return modificar(id, actor, 'revisar', actividad => {
    const fecha = new Date();
    fecha.setUTCMilliseconds(0);
    const cambios = {
      estado: 'observado', observacion: texto.trim(), fecha_observacion: fecha,
      fecha_limite_reenvio: vencimientoCorreccion(actividad, fecha), correccion_habilitada: false,
    };
    Object.assign(actividad, cambios);
    return { message: 'Observación registrada exitosamente', ...cambios };
  });
}
module.exports = { updateObservacion };
