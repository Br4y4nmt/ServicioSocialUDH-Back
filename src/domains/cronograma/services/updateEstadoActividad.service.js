const { modificar, fallo } = require('./permisosEvidencia');

async function updateEstadoActividad(id, estado, actor) {
  if (estado !== 'aprobado') throw fallo(400, 'Para observar una evidencia debes registrar el motivo.');
  return modificar(id, actor, 'revisar', actividad => {
    actividad.estado = 'aprobado';
    actividad.correccion_habilitada = false;
    return { message: 'Estado actualizado correctamente', estado: actividad.estado, correccion_habilitada: false };
  });
}

module.exports = { updateEstadoActividad };
