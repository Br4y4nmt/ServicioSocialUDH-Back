const Foto = require('../../../../models/EvidenciaActividad');
const { bloqueo, version, historial } = require('./historialFechas');
const Borrador = require('../../../../models/BorradorPlan');
const { verificarSupervisor } = require('../../plan/services/permisosPlan');
const { estadoVigente } = require('../../trabajo-social/services/vigencia');
const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const CronogramaActividades = require(
  '../../../../models/CronogramaActividad'
);

const crearError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const getFechasFinPrimero = async ({
  usuarioId, actor,
}) => {
  let trabajo =
    await TrabajoSocialSeleccionado.findOne({
      where: {
        ...estadoVigente(),
        usuario_id: usuarioId,
      },
      order: [['id', 'DESC']],
    });

  if (!trabajo && actor?.rol === 'gestor-udh') {
    const { buscarMembresia } = require('../../integrantes/services/miGrupo.service');
    const grupo = await buscarMembresia(usuarioId);
    if (grupo) trabajo = await TrabajoSocialSeleccionado.findByPk(grupo.id);
  }

  if (!trabajo) {
    throw crearError(
      404,
      'No se encontró un trabajo social para este estudiante.'
    );
  }

  await verificarSupervisor(trabajo, actor?.rol, actor?.id || actor?.id_usuario);
  const cronogramas =
    await CronogramaActividades.findAll({
      where: {
        trabajo_social_id: trabajo.id,
      },
      attributes: [
        'id',
        'actividad', 'justificacion', 'resultados',
        'horas',
        'fecha',
        'fecha_fin_primero', 'plazos_evidencia', 'fecha_fin', 'estado', 'fecha_observacion',
      ],
      order: [['fecha', 'ASC'], ['id', 'ASC']],
    });

  if (cronogramas.length === 0) {
    throw crearError(
      404,
      'No se encontraron cronogramas para este trabajo social.'
    );
  }

  const fotos = await Foto.porActividad(cronogramas);
  const envio = await Borrador.findByPk(trabajo.id, { attributes: ['campos', 'archivo_convenio', 'version'] });
  return {
    message: 'Fechas obtenidas correctamente',
    total: cronogramas.length,
    ...(actor.rol === 'gestor-udh' && {
      fechaPresentacion: envio?.campos?.fechaPresentacion, bloqueo: bloqueo(trabajo, envio),
      modalidad: trabajo.tipo_servicio_social, trabajoId: trabajo.id, version: version(trabajo, envio), historial: await historial(trabajo.id),
    }),
    cronogramas: cronogramas.map(item => ({
      id: item.id, actividad: item.actividad, justificacion: item.justificacion, resultados: item.resultados, fecha: item.fecha, fecha_fin_primero: item.fecha_fin_primero,
      horas: item.horas, periodoEstimado: envio?.campos?.periodoEstimado, bloqueo: bloqueo(trabajo, envio, item, fotos.has(item.id)),
    })),
  };
};

module.exports = {
  getFechasFinPrimero,
};
