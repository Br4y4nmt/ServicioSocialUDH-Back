const Actividad = require('../../../../models/CronogramaActividad');
const Trabajo = require('../../../../models/TrabajoSocialSeleccionado');
const Habilitacion = require('../../../../models/HabilitacionEvidencia');
const { identificar, fallo, permitir } = require('./permisosEvidencia');
const { historial, plazosVigentes } = require('./plazosVigentes');
const { plazoActual } = require('../utils/plazos');
const { validarAutorizacionPdf, conAutorizacion } = require('../../documentos/autorizacionPdf');
const { carpeta, leerPDF } = require('../utils/autorizacionEvidencia');

function gestor(actor) {
  if (actor?.rol !== 'gestor-udh' || !actor.id) throw fallo(403, 'Solo la Oficina de SSU puede habilitar evidencias.');
}

function admiteHabilitacion(item, plazo) {
  const observada = item.estado === 'observado' && Boolean(item.evidencia);
  const sinEntrega = !item.evidencia && item.estado == null;
  return (observada || sinEntrega) && plazo.estado === 'vencido' && plazo.inicio <= plazo.limite;
}

function omisionesTrabajo(items, registros, ahora) {
  const vencidas = [];
  for (const item of items) {
    const plazo = plazoActual(item, ahora);
    if (!admiteHabilitacion(item, plazo)) continue;
    vencidas.push({ id: item.id, limite: plazo.limite, tipo: item.estado === 'observado' ? 'correccion' : 'entrega' });
  }
  vencidas.sort((a, b) => a.limite - b.limite || a.id - b.id);
  // Reservar los números ya registrados, incluso si se autorizaron fuera de orden.
  const usados = new Set(registros.map(r => r.numero_omision));
  const pendientes = new Map();
  let numero = 0;
  for (const vencida of vencidas) {
    do { numero++; } while (usados.has(numero));
    pendientes.set(vencida.id, {
      numero_omision: numero, tipo_plazo: vencida.tipo,
      fecha_limite_anterior: vencida.limite.toISOString(),
    });
  }
  const total = registros.length + vencidas.length;
  const advertencia = total >= 3
    ? 'El trabajo acumula tres o más omisiones. Aplica el procedimiento de la Oficina de SSU antes de continuar.'
    : total === 2
      ? 'Revisa las omisiones del trabajo y confirma que la Oficina de SSU autorizó la ampliación.'
      : total === 1 ? 'Registra el motivo, adjunta la autorización y establece un nuevo plazo.' : null;
  return {
    pendientes,
    resumen: {
      total_omisiones: total, numero_habilitacion: registros.length + 1,
      requiere_confirmacion: total >= 2, advertencia,
    },
  };
}

function evaluar(items, registros, actividadId, ahora) {
  const { pendientes, resumen } = omisionesTrabajo(items, registros, ahora);
  const omision = pendientes.get(actividadId);
  if (!omision) throw fallo(409, 'Solo se habilitan entregas o correcciones vencidas que sigan pendientes de envío.');
  return { actividad_id: actividadId, ...omision, ...resumen };
}

async function conTrabajo(id, actor, ejecutar) {
  gestor(actor);
  const actividadId = identificar(id);
  const ref = await Actividad.findByPk(actividadId, { attributes: ['trabajo_social_id'] });
  if (!ref) throw fallo(404, 'Actividad no encontrada.');
  return Trabajo.sequelize.transaction(async transaction => {
    // Serializar autorizaciones de actividades distintas del mismo grupo.
    const opciones = { transaction, lock: transaction.LOCK.UPDATE };
    const trabajo = await Trabajo.findByPk(ref.trabajo_social_id, opciones);
    if (!trabajo) throw fallo(404, 'Trabajo no encontrado.');
    await permitir(trabajo, actor, 'autorizar', transaction);
    const filas = await Actividad.findAll({
      where: { trabajo_social_id: trabajo.id }, order: [['id', 'ASC']], ...opciones,
    });
    const registros = await historial(filas, transaction);
    const items = await plazosVigentes(filas, transaction, registros);
    const ahora = new Date();
    const resumen = evaluar(items, registros, actividadId, ahora);
    return ejecutar({ ...resumen, trabajo_social_id: trabajo.id }, ahora, transaction);
  });
}

function consultar(id, actor) {
  return conTrabajo(id, actor, resumen => resumen);
}

async function autorizar(id, actor, datos, documento) {
  gestor(actor);
  const motivo = typeof datos?.motivo === 'string' ? datos.motivo.trim() : '';
  if (!motivo || Buffer.byteLength(motivo) > 65535) throw fallo(400, 'Ingresa un motivo válido.');
  const fecha = datos.nueva_fecha_limite;
  const limite = new Date(typeof fecha === 'string' ? fecha : NaN);
  if (!Number.isFinite(+limite) || limite.toISOString() !== fecha || limite.getUTCFullYear() > 9999) {
    throw fallo(400, 'Envía la fecha límite en formato ISO UTC con milisegundos.');
  }
  await validarAutorizacionPdf(documento);
  try {
    return await conAutorizacion(Habilitacion, carpeta, documento.buffer, guardar =>
      conTrabajo(id, actor, (resumen, ahora, transaction) => {
        if (limite <= ahora) throw fallo(400, 'La nueva fecha límite debe ser futura.');
        for (const campo of ['fecha_limite_anterior', 'numero_omision', 'numero_habilitacion', 'total_omisiones']) {
          if (datos[campo] !== String(resumen[campo])) {
            throw fallo(409, 'Consulta nuevamente los plazos y omisiones antes de autorizar.');
          }
        }
        if (resumen.requiere_confirmacion && datos.confirmar !== 'true') throw fallo(409, resumen.advertencia);
        return guardar(transaction, {
          trabajo_social_id: resumen.trabajo_social_id, actividad_id: resumen.actividad_id,
          usuario_id: identificar(actor.id), tipo_plazo: resumen.tipo_plazo,
          numero_omision: resumen.numero_omision, numero_habilitacion: resumen.numero_habilitacion,
          motivo,
          fecha_limite_anterior: new Date(resumen.fecha_limite_anterior),
          fecha_habilitacion: ahora, nueva_fecha_limite: limite,
        }, registro => ({ ...resumen, id: registro.id, fecha_habilitacion: ahora, nueva_fecha_limite: limite }));
      }));
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') throw fallo(409, 'La habilitación ya fue registrada.');
    throw error;
  }
}

async function historialTrabajo(id, actor) {
  gestor(actor);
  const trabajoId = identificar(id);
  const trabajo = await Trabajo.findByPk(trabajoId, { attributes: ['id'] });
  if (!trabajo) throw fallo(404, 'Trabajo social no encontrado.');
  // Solo datos de auditoría. El PDF se obtiene por la ruta protegida de cada registro.
  return Habilitacion.findAll({
    where: { trabajo_social_id: trabajoId },
    attributes: [
      'id', 'actividad_id', 'usuario_id', 'numero_habilitacion', 'numero_omision',
      'tipo_plazo', 'motivo', 'fecha_habilitacion', 'fecha_limite_anterior', 'nueva_fecha_limite',
    ],
    include: [
      { association: 'actividad', attributes: ['actividad'] },
      { association: 'gestor', attributes: ['email'] },
    ],
    order: [['numero_habilitacion', 'DESC']],
  });
}

// El respaldo sigue disponible para auditoría después de cerrar el trabajo.
async function documento(id, actor) {
  gestor(actor);
  const registro = await Habilitacion.findByPk(identificar(id), {
    attributes: ['id', 'documento_autorizacion'],
  });
  if (!registro) throw fallo(404, 'Documento de autorización no disponible.');
  return {
    nombre: 'autorizacion-evidencia-' + registro.id + '.pdf',
    contenido: await leerPDF(registro.documento_autorizacion),
  };
}

module.exports = { consultar, autorizar, documento, omisionesTrabajo, admiteHabilitacion, historialTrabajo };
