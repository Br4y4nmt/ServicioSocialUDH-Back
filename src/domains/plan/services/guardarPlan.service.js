const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { PDFDocument } = require('pdf-lib');
const { campos, extraer, politica } = require('../../cronograma/utils/plazos');
const CronogramaActividad = require('../../../../models/CronogramaActividad');
const SystemConfig = require('../../../../models/SystemConfig');
const { conservarEnvio, retirar } = require('./borradorPlan.service');
const { guardarConArchivos, escribirPdf } = require('./guardarConArchivos');
const { generarPlanServicioSocialPdf } = require('./planPdf.service');
const { prepararPlan, crearError } = require('./prepararPlan');

const directorio = path.resolve(__dirname, '../../../../uploads/planes_labor_social');

async function configuracion(transaction) {
  const config = await SystemConfig.findByPk(1, {
    attributes: ['subida_plan_servicio_social_habilitada', ...campos],
    transaction, lock: transaction?.LOCK.SHARE,
  });
  if (!config) throw crearError(500, 'Configuración del sistema no encontrada');
  if (Number(config.subida_plan_servicio_social_habilitada) !== 1) {
    throw crearError(403, 'La subida del plan social está deshabilitada actualmente');
  }
  return config;
}

async function guardarPlan({ usuarioId, body, file }) {
  const { trabajo, data, anexoPdf, actividadesValidadas } = await prepararPlan(usuarioId, body, file);
  await configuracion();
  let paginasConvenio;
  try {
    paginasConvenio = (await PDFDocument.load(anexoPdf)).getPageCount();
    if (!paginasConvenio) throw new Error();
  } catch {
    throw crearError(400, 'El convenio debe ser un PDF legible con al menos una página.');
  }

  // Renderizar antes de bloquear las filas de MySQL.
  const pdf = await generarPlanServicioSocialPdf({ ...data, actividades: actividadesValidadas }, [anexoPdf]);
  if ((await PDFDocument.load(pdf)).getPageCount() <= paginasConvenio) {
    throw crearError(500, 'No se pudo generar el plan completo.');
  }
  await fs.mkdir(directorio, { recursive: true });
  const nombreArchivo = `plan_servicio_social_${trabajo.id}_${randomUUID()}.pdf`;
  const { anterior } = await guardarConArchivos(trabajo.id, async (transaction, archivos) => {
    const vigente = await conservarEnvio(trabajo, usuarioId, data, actividadesValidadas,
      anexoPdf, transaction, archivos);
    const config = await configuracion(transaction);
    archivos.plan = nombreArchivo;
    archivos.cantidad = actividadesValidadas.length;
    await escribirPdf(path.join(directorio, nombreArchivo), pdf, archivos, 0o644);

    // Un reenvío por observación conserva el plazo original.
    const where = { trabajo_social_id: trabajo.id };
    const previo = await CronogramaActividad.findOne({
      where, attributes: ['plazos_evidencia'], transaction, lock: transaction.LOCK.UPDATE,
    });
    const plazos = previo ? politica(previo) : extraer(config);
    await CronogramaActividad.destroy({ where, transaction });
    await CronogramaActividad.bulkCreate(actividadesValidadas.map(a => ({
      trabajo_social_id: trabajo.id,
      actividad: a.actividad,
      justificacion: a.justificacion,
      fecha: a.fecha,
      fecha_fin_primero: a.fechaFin,
      horas: a.horas,
      plazos_evidencia: plazos,
      resultados: a.resultados,
    })), { transaction, validate: true });
    await vigente.update({
      ultimo_avance: new Date(),
      archivo_plan_social: nombreArchivo,
      conformidad_plan_social: 'pendiente',
    }, { transaction });
  });

  if (anterior) await retirar(anterior);
  return {
    message: 'Plan de servicio social generado y enviado correctamente',
    archivo: nombreArchivo,
    ruta: `/uploads/planes_labor_social/${nombreArchivo}`,
  };
}

module.exports = { guardarPlan };
