const fs = require('node:fs/promises');
const Borrador = require('../../../../models/BorradorPlan');
const Cronograma = require('../../../../models/CronogramaActividad');
const { archivar, ultimaObservacion } = require('./planObservado');
const { ruta } = require('./borradorPlan.service');
const { normalizarActividad } = require('./reglasPlan');

function fecha(valor) {
  if (valor instanceof Date) return valor.toISOString().slice(0, 10);
  return String(valor || '').slice(0, 10);
}

const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);
const SystemConfig = require(
  '../../../../models/SystemConfig'
);

const crearError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const corregirPlan = async (trabajoId, usuarioId) => {
  const config =
    await SystemConfig.findByPk(1);

  if (!config) {
    throw crearError(
      500,
      'Configuración del sistema no encontrada'
    );
  }

  if (
    Number(
      config.subida_plan_servicio_social_habilitada
    ) !== 1
  ) {
    throw crearError(
      403,
      'La subida del plan social está deshabilitada actualmente'
    );
  }

  return TrabajoSocialSeleccionado.sequelize.transaction(async transaction => {
    const opciones = { transaction, lock: transaction.LOCK.UPDATE };
    const trabajo = await TrabajoSocialSeleccionado.findByPk(trabajoId, opciones);
    if (!trabajo) throw crearError(404, 'Trabajo social no encontrado.');
    if (!usuarioId || Number(trabajo.usuario_id) !== Number(usuarioId)) {
      throw crearError(403, 'Solo el responsable puede corregir el plan.');
    }
    if (trabajo.estado_plan_labor_social !== 'aceptado' || trabajo.conformidad_plan_social !== 'rechazado') {
      throw crearError(409, 'El plan ya no está disponible para corrección. Actualiza la página.');
    }

    const previo = await Borrador.findByPk(trabajo.id, opciones);
    const borrador = previo || Borrador.build({ trabajo_social_id: trabajo.id });
    // El cronograma oficial es la referencia si existía un borrador anterior al envío.
    const filas = await Cronograma.findAll({
      where: { trabajo_social_id: trabajo.id }, order: [['id', 'ASC']], transaction,
    });
    if (filas.length) {
      borrador.actividades = filas.map(fila => normalizarActividad({
        actividad: fila.actividad, horas: fila.horas, justificacion: fila.justificacion, resultados: fila.resultados,
        fecha: fecha(fila.fecha), fechaFin: fecha(fila.fecha_fin_primero || fila.fecha_fin),
      }));
    }
    if (borrador.archivo_convenio) {
      try { await fs.access(ruta(borrador.archivo_convenio)); }
      catch (error) {
        if (error.code !== 'ENOENT') throw error;
        borrador.archivo_convenio = null;
      }
    }
    borrador.paso_actual = previo ? 6 : 1;
    borrador.changed('paso_actual', true);
    await borrador.save({ transaction });

    // Compatibilidad con planes antiguos cuyo PDF todavía está asociado.
    if (trabajo.archivo_plan_social) {
      await archivar(trabajo, await ultimaObservacion(trabajo.id, transaction), transaction);
    }
    await trabajo.update({ conformidad_plan_social: null, archivo_plan_social: null }, { transaction });
    return { message: 'El plan está disponible para corrección.' };
  });
};

module.exports = { corregirPlan };
