const { modificar, fallo } = require('./permisosEvidencia');
const { correccion } = require('../utils/plazos');

async function habilitarCorreccion(id, actor) {
  return modificar(id, actor, 'entregar', (actividad, vigente) => {
    if (!vigente.evidencias.length || actividad.estado !== 'observado') {
      throw fallo(409, 'La actividad no tiene una evidencia observada.');
    }
    const { inicio, limite } = correccion(vigente);
    const ahora = new Date();
    if (!inicio || !limite || ahora < inicio) throw fallo(400, 'El plazo de corrección no está disponible.');
    if (ahora > limite) throw fallo(403, 'El plazo de corrección ha finalizado.');
    actividad.correccion_habilitada = true;
    return { message: 'Corrección habilitada correctamente', correccion_habilitada: true };
  });
}
module.exports = { habilitarCorreccion };
