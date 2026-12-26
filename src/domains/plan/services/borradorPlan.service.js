const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { PDFDocument } = require('pdf-lib');
const { guardarConArchivos, escribirPdf } = require('./guardarConArchivos');
const Trabajo = require('../../../../models/TrabajoSocialSeleccionado');
const Borrador = require('../../../../models/BorradorPlan');
const { ultimaObservacion, rutaObservado } = require('./planObservado');
const { exigirPlazo } = require('./plazoExcepcional');
const { campos } = require('./reglasPlan');

const carpeta = path.resolve(__dirname, '../../../../privado/borradores_plan');
const fallo = (status, message) => Object.assign(new Error(message), { status });
const conflicto = () => fallo(409, 'Hay otra versión guardada. Recupera el avance antes de volver a guardar.');
const objeto = v => v !== null && typeof v === 'object' && !Array.isArray(v);

function seleccionar(obj, claves) {
  if (!objeto(obj)) throw fallo(400, 'El formato del borrador no es válido.');
  const salida = {};
  for (const clave of claves) {
    if (!Object.prototype.hasOwnProperty.call(obj, clave)) continue;
    if (typeof obj[clave] !== 'string') throw fallo(400, 'Los campos del borrador deben ser texto.');
    salida[clave] = obj[clave];
  }
  return salida;
}

function interpretar(texto) {
  let datos;
  try { datos = JSON.parse(texto); }
  catch { throw fallo(400, 'No se pudo leer el borrador.'); }
  if (!objeto(datos) || !Number.isInteger(datos.paso) || datos.paso < 1 || datos.paso > 6 ||
      !Array.isArray(datos.actividades) || (datos.version != null &&
      (!Number.isSafeInteger(datos.version) || datos.version < 0))) {
    throw fallo(400, 'Revisa el paso, la versión y el cronograma del borrador.');
  }
  return {
    version: datos.version ?? null,
    valores: {
      paso_actual: datos.paso,
      campos: seleccionar(datos.campos, Object.keys(campos)),
      actividades: datos.actividades.map(fila => seleccionar(fila,
        ['actividad', 'justificacion', 'fecha', 'fechaFin', 'horas', 'resultados'])),
    },
  };
}

async function verificarTrabajo(id, usuario, transaction, periodo) {
  if (!usuario || !Number.isSafeInteger(Number(id)) || Number(id) < 1) throw fallo(400, 'Trabajo no válido.');
  const trabajo = await Trabajo.findOne({
    where: { id, usuario_id: usuario, estado_plan_labor_social: 'aceptado' },
    transaction, lock: transaction?.LOCK.UPDATE,
  });
  if (!trabajo) throw fallo(403, 'Solo el responsable de un trabajo aceptado puede gestionar su borrador.');
  if (trabajo.archivo_plan_social || trabajo.conformidad_plan_social) {
    throw fallo(403, 'El plan ya fue presentado. Revisa el estado de tu solicitud.');
  }
  await exigirPlazo(trabajo, periodo, transaction);
  return trabajo;
}

function ruta(nombre) {
  if (!/^[a-f0-9-]{36}\.pdf$/.test(nombre)) throw fallo(400, 'Referencia de convenio inválida.');
  return path.join(carpeta, nombre);
}

async function retirar(nombre) {
  try { await fs.unlink(ruta(nombre)); }
  catch (error) { if (error.code !== 'ENOENT') console.error('No se pudo retirar el convenio anterior', error); }
}

async function persistir(id, valores, version, buffer, transaction, archivos) {
  const previo = await Borrador.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
  if (version !== undefined && (previo?.version ?? null) !== version) throw conflicto();
  if (buffer) {
    await fs.mkdir(carpeta, { recursive: true });
    archivos.nuevo = randomUUID() + '.pdf';
    await escribirPdf(ruta(archivos.nuevo), buffer, archivos);
    archivos.anterior = previo?.archivo_convenio;
    valores.archivo_convenio = archivos.nuevo;
  }
  const registro = previo || Borrador.build({ trabajo_social_id: id });
  registro.set(valores);
  await registro.save({ transaction });
  return { version: registro.version, actualizado: registro.updatedAt };
}

// El envío es la fuente de la corrección, incluso si el autoguardado aún estaba pendiente.
async function conservarEnvio(previo, usuario, datos, actividades, anexo, transaction, archivos) {
  const id = previo.id;
  const vigente = await verificarTrabajo(id, usuario, transaction, datos.periodoEstimado);
  const camposOrigen = ['carta_aceptacion_pdf', 'facultad_id', 'programa_academico_id',
    'labor_social_id', 'linea_accion_id', 'docente_id'];
  if (!vigente.carta_aceptacion_pdf || camposOrigen.some(c => previo[c] !== vigente[c])) {
    throw fallo(409, 'Los datos del trabajo cambiaron. Revisa el plan antes de enviarlo.');
  }
  const valores = { campos: seleccionar(datos, Object.keys(campos)), actividades, paso_actual: 6 };
  await persistir(id, valores, undefined, anexo, transaction, archivos);
  return vigente;
}

async function guardar(id, usuario, texto, archivo) {
  const { version, valores } = interpretar(texto);
  if (archivo) {
    if (archivo.mimetype !== 'application/pdf' || archivo.buffer.subarray(0, 5).toString() !== '%PDF-') {
      throw fallo(400, 'El convenio debe ser un PDF válido.');
    }
    try { if (!(await PDFDocument.load(archivo.buffer)).getPageCount()) throw new Error(); }
    catch { throw fallo(400, 'El convenio está dañado o protegido. Selecciona otro PDF.'); }
  }
  let envio;
  try {
    envio = await guardarConArchivos(id, async (transaction, archivos) => {
      const trabajo = await verificarTrabajo(id, usuario, transaction, valores.campos.periodoEstimado);
      const guardado = await persistir(id, valores, version, archivo?.buffer, transaction, archivos);
      if (guardado.version !== version) await trabajo.update({ ultimo_avance: new Date() }, { transaction });
      return guardado;
    });
  } catch (error) {
    if (['SequelizeOptimisticLockError', 'SequelizeUniqueConstraintError'].includes(error.name)) throw conflicto();
    throw error;
  }
  if (envio.anterior) await retirar(envio.anterior);
  return envio.resultado;
}

async function recuperar(id, usuario, versionArchivo) {
  await verificarTrabajo(id, usuario);
  const fila = await Borrador.findByPk(id);
  if (!fila) throw fallo(404, 'Todavía no hay un avance guardado.');
  if (versionArchivo !== undefined) {
    if (String(fila.version) !== versionArchivo) throw conflicto();
    if (!fila.archivo_convenio) throw fallo(404, 'No hay convenio guardado.');
    return fs.readFile(ruta(fila.archivo_convenio));
  }
  const observacion = await ultimaObservacion(id);
  let tieneOriginal = false;
  if (observacion) {
    try {
      await fs.access(rutaObservado(id, observacion.id));
      tieneOriginal = true;
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  return { tieneOriginal, observacion: observacion?.observacion || null, campos: fila.campos, actividades: fila.actividades, paso: fila.paso_actual,
    version: fila.version, actualizado: fila.updatedAt, tieneConvenio: Boolean(fila.archivo_convenio) };
}

async function original(id, usuario) {
  await verificarTrabajo(id, usuario);
  const nota = await ultimaObservacion(id);
  if (!nota) throw fallo(404, 'No hay un plan observado.');
  return fs.readFile(rutaObservado(id, nota.id));
}

module.exports = { guardar, recuperar, conservarEnvio, retirar, ruta, original };
