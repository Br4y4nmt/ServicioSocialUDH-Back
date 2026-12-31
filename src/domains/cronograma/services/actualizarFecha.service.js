const fs = require('node:fs/promises');
const { isDeepStrictEqual } = require('node:util');
const Trabajo = require('../../../../models/TrabajoSocialSeleccionado');
const Foto = require('../../../../models/EvidenciaActividad');
const Cronograma = require('../../../../models/CronogramaActividad');
const Borrador = require('../../../../models/BorradorPlan');
const Procedimiento = require('../../../../models/ProcedimientoSSU');
const { obtenerFechaCalendario } = require('../utils/fechas.util');
const { entrega } = require('../utils/plazos');
const { crearVersion, rutaPlan } = require('../../plan/services/versionPlan');
const { ruta: rutaConvenio } = require('../../plan/services/borradorPlan.service');
const { leerPdf } = require('../../documentos/validaciones');
const { campos, validarCronograma, fechaValida, normalizarActividad } = require('../../plan/services/reglasPlan');
const { tipo, bloqueo, version } = require('./historialFechas');

const fallo = (status, message) => Object.assign(new Error(message), { status });

function texto(valor, etiqueta, maximo) {
  if (typeof valor !== 'string' || !valor.trim() || valor.trim().length > maximo) {
    throw fallo(400, 'Completa ' + etiqueta + ' (máximo ' + maximo + ' caracteres).');
  }
  return valor.trim();
}

async function preparar(id, body, transaction) {
  const opciones = transaction ? { transaction, lock: transaction.LOCK.UPDATE } : {};
  const trabajo = await Trabajo.findByPk(id, opciones);
  if (!trabajo) throw fallo(404, 'El trabajo ya no está vigente.');
  const plan = await Borrador.findByPk(id, opciones);
  const impedimento = bloqueo(trabajo, plan);
  if (impedimento) throw fallo(409, impedimento);
  if (body.version !== version(trabajo, plan)) throw fallo(409, 'El plan cambió. Vuelve a abrir el expediente.');
  if (Object.keys(campos).some(k => !plan.campos[k])) throw fallo(409, 'El plan histórico no contiene todos los datos para generar una versión completa.');

  const filas = await Cronograma.findAll({
    where: { trabajo_social_id: trabajo.id }, order: [['id', 'ASC']], ...opciones,
  });
  if (!filas.length || !Array.isArray(body.actividades) || body.actividades.length > filas.length) {
    throw fallo(400, 'Revisa el listado de actividades.');
  }
  const cambios = new Map();
  for (const item of body.actividades) {
    if (!Number.isSafeInteger(item?.id) || cambios.has(item.id) ||
        typeof item.fecha !== 'string' || typeof item.fechaFin !== 'string' ||
        !fechaValida(item.fecha) || !fechaValida(item.fechaFin)) throw fallo(400, 'Actividad o fechas inválidas.');
    cambios.set(item.id, item);
  }

  const fotos = await Foto.porActividad(filas, transaction);
  const anteriores = [];
  const nuevas = [];
  const actividades = filas.map(fila => {
    const actual = normalizarActividad({
      actividad: fila.actividad, justificacion: fila.justificacion, resultados: fila.resultados,
      horas: fila.horas, fecha: fila.fecha, fechaFin: obtenerFechaCalendario(fila.fecha_fin_primero),
    });
    const cambio = cambios.get(fila.id);
    if (!cambio) return actual;
    cambios.delete(fila.id);
    if (actual.fecha === cambio.fecha && actual.fechaFin === cambio.fechaFin) return actual;
    const razon = bloqueo(trabajo, plan, fila, fotos.has(fila.id));
    if (razon) throw fallo(409, razon);
    const nuevoPlazo = entrega({ fecha: cambio.fecha, fecha_fin_primero: cambio.fechaFin, plazos_evidencia: fila.plazos_evidencia });
    if (nuevoPlazo.limite < new Date()) throw fallo(409, 'La nueva fecha dejaría la evidencia vencida.');
    anteriores.push({ id: fila.id, actividad: fila.actividad, fecha: actual.fecha, fechaFin: actual.fechaFin });
    nuevas.push({ id: fila.id, fecha: cambio.fecha, fechaFin: cambio.fechaFin });
    return { ...actual, fecha: cambio.fecha, fechaFin: cambio.fechaFin };
  });
  if (cambios.size) throw fallo(409, 'Una actividad no pertenece al trabajo seleccionado.');
  const presentacion = body.fechaPresentacion;
  if (typeof presentacion !== 'string' || !fechaValida(presentacion)) throw fallo(400, 'Fecha de presentación inválida.');
  const previa = plan.campos.fechaPresentacion;
  if (!nuevas.length && previa === presentacion) throw fallo(400, 'No hay cambios de fechas.');
  if (nuevas.length) {
    // No aplicar la restricción de fechas futuras a las actividades ya realizadas.
    const mensaje = validarCronograma(actividades, plan.campos.periodoEstimado, null, false, true);
    if (mensaje) throw fallo(400, mensaje);
  }
  if (actividades.some(a => a.fecha < presentacion)) {
    throw fallo(400, 'La presentación no puede ser posterior al inicio del cronograma.');
  }
  const detalle = {
    anterior: { fechaPresentacion: previa, actividades: anteriores },
    nueva: { fechaPresentacion: presentacion, actividades: nuevas },
    planAnterior: trabajo.archivo_plan_social,
  };
  return { trabajo, plan, filas, detalle, actividades, datos: { ...plan.campos, fechaPresentacion: presentacion } };
}

async function actualizarFecha({ id, body, actor }) {
  const gestor = actor?.id || actor?.id_usuario;
  if (actor?.rol !== 'gestor-udh' || !gestor) throw fallo(403, 'Solo la Oficina de SSU puede modificar fechas.');
  if (!/^[1-9]\d*$/.test(String(id))) throw fallo(400, 'Trabajo inválido.');
  const motivo = texto(body?.motivo, 'el motivo', 1000);
  const autorizacion = texto(body?.autorizacion, 'la autorización', 255);
  const inicial = await preparar(id, body);
  const convenio = await leerPdf(rutaConvenio(inicial.plan.archivo_convenio));
  const { nombre, pdf } = await crearVersion(inicial.trabajo, inicial.datos, inicial.actividades, convenio);
  const destino = rutaPlan(nombre);
  await fs.writeFile(destino, pdf, { flag: 'wx', mode: 0o600 });
  let confirmando = false;
  try {
    await leerPdf(destino);
    await Trabajo.sequelize.transaction(async transaction => {
      const vigente = await preparar(id, body, transaction);
      if (!isDeepStrictEqual(inicial.detalle, vigente.detalle) || !isDeepStrictEqual(inicial.actividades, vigente.actividades)) {
        throw fallo(409, 'El cronograma cambió. Actualiza la vista antes de continuar.');
      }
      for (const cambio of vigente.detalle.nueva.actividades) {
        const fila = vigente.filas.find(f => f.id === cambio.id);
        await fila.update({ fecha: cambio.fecha, fecha_fin_primero: new Date(cambio.fechaFin) }, { transaction });
      }
      await vigente.plan.update({ campos: vigente.datos, actividades: vigente.actividades }, { transaction });
      await vigente.trabajo.update({ archivo_plan_social: nombre }, { transaction });
      await Procedimiento.create({
        tipo, trabajo_social_id: id, gestor_id: gestor, motivo, autorizacion,
        detalle: { ...vigente.detalle, planNuevo: nombre },
      }, { transaction });
      confirmando = true;
    });
    return { message: 'Fechas actualizadas y nueva versión del plan registrada.' };
  } catch (error) {
    if (!confirmando) await fs.unlink(destino).catch(e => console.error('Plan no publicado', e.code));
    throw error;
  }
}

module.exports = { actualizarFecha };
