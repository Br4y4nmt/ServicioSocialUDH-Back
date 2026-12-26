const path = require('node:path');
const Trabajo = require('../../../../models/TrabajoSocialSeleccionado');
const Observacion = require('../../../../models/ObservacionTrabajoSocial');
const { verificarSupervisor } = require('../../plan/services/permisosPlan');
const { leerPdf } = require('../../documentos/validaciones');
const { carpeta, fallo, cargarTrabajo } = require('./informe');

async function actualizarEstadoInforme({ trabajoId, nuevoEstado, observacion, usuarioId, rol, archivoRevisado }) {
  if (!['aprobado', 'rechazado'].includes(nuevoEstado)) throw fallo(400, 'Estado inválido.');
  const motivo = typeof observacion === 'string' ? observacion.trim() : '';
  if (nuevoEstado === 'rechazado' && !motivo) throw fallo(400, 'Indica el motivo del rechazo.');

  return Trabajo.sequelize.transaction(async transaction => {
    const trabajo = await cargarTrabajo(trabajoId, transaction);
    if (rol !== 'programa-academico') {
      await verificarSupervisor(trabajo, rol, usuarioId, transaction);
    }
    if (trabajo.estado_informe_final !== 'pendiente' || !archivoRevisado ||
        trabajo.informe_final_pdf !== archivoRevisado || path.basename(archivoRevisado) !== archivoRevisado) {
      throw fallo(409, 'El informe cambió o ya fue revisado. Actualiza la lista antes de continuar.');
    }

    if (nuevoEstado === 'rechazado') {
      await Observacion.create({
        trabajo_id: trabajo.id, usuario_id: usuarioId,
        tipo: 'rechazo_informe', observacion: motivo,
      }, { transaction });
    } else {
      try {
        await leerPdf(path.join(carpeta, archivoRevisado));
      } catch {
        throw fallo(409, 'No se puede aprobar el informe porque el PDF no está disponible o es ilegible.');
      }
    }
    await trabajo.update({ estado_informe_final: nuevoEstado }, { transaction });
    return { message: `Estado del informe actualizado a '${nuevoEstado}' correctamente`, trabajo };
  });
}

module.exports = { actualizarEstadoInforme };
