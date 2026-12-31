const sequelize = require('../../../../config/database');
const Trabajo = require('../../../../models/TrabajoSocialSeleccionado');
const Borrador = require('../../../../models/BorradorPlan');
const Procedimiento = require('../../../../models/ProcedimientoSSU');
const Usuario = require('../../../../models/Usuario');

const tipo = 'cambio_institucion';
const error = (status, message) => Object.assign(new Error(message), { status });
const normalizar = valor => typeof valor === 'string' ? valor.trim().replace(/\s+/g, ' ') : '';
const detalle = fila => typeof fila.detalle === 'string' ? JSON.parse(fila.detalle) : fila.detalle;

function obligatorio(valor, campo, maximo) {
  const texto = normalizar(valor);
  if (!texto || texto.length > maximo) throw error(400, 'Completa ' + campo + ' (máximo ' + maximo + ' caracteres).');
  return texto;
}

async function cargar(id, transaction) {
  if (!/^[1-9]\d*$/.test(String(id))) throw error(400, 'Trabajo inválido.');
  const opciones = transaction ? { transaction, lock: transaction.LOCK.UPDATE } : {};
  const trabajo = await Trabajo.findByPk(id, opciones);
  if (!trabajo || trabajo.estado_plan_labor_social !== 'aceptado') {
    throw error(404, 'No se encontró un trabajo aceptado y vigente.');
  }
  const plan = await Borrador.findByPk(id, opciones);
  const registros = await Procedimiento.findAll({
    where: { tipo, trabajo_social_id: id }, order: [['id', 'DESC']], ...opciones,
  });
  const campos = typeof plan?.campos === 'string' ? JSON.parse(plan.campos) : plan?.campos || {};
  return { trabajo, plan, campos, registros };
}

async function historial(registros) {
  if (!registros.length) return [];
  const gestores = await Usuario.findAll({
    where: { id_usuario: registros.map(r => r.gestor_id) }, attributes: ['id_usuario', 'email'],
  });
  const correos = new Map(gestores.map(g => [g.id_usuario, g.email]));
  return registros.map(r => ({
    id: r.id, anterior: detalle(r).anterior, nueva: detalle(r).nueva,
    gestor: correos.get(r.gestor_id) || 'Usuario #' + r.gestor_id,
    fecha: r.fecha, motivo: r.motivo, autorizacion: r.autorizacion,
  }));
}

function responderError(res, err) {
  if (err.status && err.status < 500) return res.status(err.status).json({ message: err.message });
  console.error('Error en el cambio de institución:', err);
  return res.status(500).json({ message: 'No se pudo procesar el cambio de institución.' });
}

function estado({ trabajo, campos, registros = [], plan }) {
  let bloqueo = '';
  if (!trabajo.archivo_plan_social || trabajo.conformidad_plan_social !== 'aceptado') {
    bloqueo = 'El cambio excepcional está previsto para planes aprobados. En un borrador, el responsable puede editar la institución.';
  } else if (trabajo.solicitud_termino === 'aprobada' || trabajo.estado_informe_final === 'aprobado' || trabajo.certificado_final) {
    bloqueo = 'Este trabajo ya tiene el término aprobado o un documento final emitido.';
  }
  if (!bloqueo && (!plan || Object.keys(require('./reglasPlan').campos).some(k => !normalizar(campos[k])))) {
    bloqueo = 'El plan histórico no contiene todos los datos del formulario. Se conserva el PDF original para evitar generar una versión incompleta.';
  }
  if (!bloqueo) {
    const actividades = typeof plan.actividades === 'string' ? JSON.parse(plan.actividades) : plan.actividades;
    if (!Array.isArray(actividades) || !actividades.length) bloqueo = 'El plan no tiene un cronograma recuperable.';
  }
  return {
    actual: normalizar(campos.nombreInstitucion), responsable: normalizar(campos.nombreResponsable),
    archivo: trabajo.archivo_plan_social,
    marco: { misionVision: campos.misionVision, areasIntervencion: campos.areasIntervencion, ubicacionPoblacion: campos.ubicacionPoblacion },
    version: [trabajo.archivo_plan_social, plan?.version, registros[0]?.id].join(':'),
    bloqueo,
  };
}

async function listar(req, res) {
  try {
    const ids = String(req.query.ids || '').split(',');
    if (ids.length > 30 || ids.some(id => !/^[1-9]\d*$/.test(id))) {
      throw error(400, 'Selecciona entre 1 y 30 trabajos válidos.');
    }
    const trabajos = await Trabajo.findAll({
      where: { id: ids, estado_plan_labor_social: 'aceptado', anulado_en: null },
      attributes: ['id', 'archivo_plan_social', 'conformidad_plan_social', 'solicitud_termino',
        'estado_informe_final', 'certificado_final'],
    });
    const planes = await Borrador.findAll({
      where: { trabajo_social_id: trabajos.map(t => t.id) },
      attributes: ['trabajo_social_id', 'campos', 'actividades'],
    });
    const porTrabajo = new Map(planes.map(p => [p.trabajo_social_id, p]));
    res.set('Cache-Control', 'no-store').json(trabajos.map(trabajo => {
      const plan = porTrabajo.get(trabajo.id);
      const campos = typeof plan?.campos === 'string' ? JSON.parse(plan.campos) : plan?.campos || {};
      const { actual, bloqueo } = estado({ trabajo, plan, campos });
      return { id: trabajo.id, actual, bloqueo };
    }));
  } catch (err) {
    responderError(res, err);
  }
}

async function consultar(req, res) {
  try {
    const datos = await cargar(req.params.trabajoId);
    res.set('Cache-Control', 'no-store').json({
      ...estado(datos), cambios: await historial(datos.registros),
    });
  } catch (err) {
    responderError(res, err);
  }
}

function validar(datos, body) {
  const { actual, responsable, version, bloqueo } = estado(datos);
  if (bloqueo) throw error(409, bloqueo);
  if (version !== body.version) throw error(409, 'Otra operación modificó el expediente. Actualiza la vista antes de continuar.');
  const anterior = actual;
  const nueva = obligatorio(body.nueva, 'la nueva institución', 255);
  if (anterior.localeCompare(nueva, 'es', { sensitivity: 'base' }) === 0) {
    throw error(400, 'La nueva institución debe ser distinta de la vigente.');
  }
  return {
    motivo: obligatorio(body.motivo, 'el motivo del cambio', 1000),
    autorizacion: obligatorio(body.autorizacion, 'la referencia de autorización', 255),
    detalle: {
      anterior, nueva, responsableAnterior: responsable,
      responsable: obligatorio(body.responsable, 'el responsable de la nueva institución', 255),
    },
  };
}

const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { PDFDocument } = require('pdf-lib');
const { leerPdf } = require('../../documentos/validaciones');
const { crearVersion, rutaPlan } = require('./versionPlan');
const { ruta: rutaConvenio } = require('./borradorPlan.service');

async function validarConvenio(bytes) {
  try {
    if (!bytes || bytes.subarray(0, 5).toString() !== '%PDF-' ||
        !bytes.subarray(-1024).includes('%%EOF')) throw new Error();
    const pdf = await PDFDocument.load(bytes, { throwOnInvalidObject: true });
    if (!pdf.getPages().some(p => p.node.Contents())) throw new Error();
  } catch {
    throw error(400, 'Adjunta un convenio PDF legible, sin contraseña y con contenido.');
  }
}

async function registrar(req, res) {
  const escritos = [];
  let confirmando = false;
  try {
    const id = req.params.trabajoId;
    const gestorId = req.user.id || req.user.id_usuario;
    if (!gestorId) throw error(403, 'No se pudo identificar al gestor.');
    const datos = await cargar(id);
    const valores = validar(datos, req.body || {});
    const convenio = req.file?.buffer;
    await validarConvenio(convenio);
    const { trabajo, plan, campos } = datos;
    const anterior = trabajo.archivo_plan_social;
    const actividades = typeof plan.actividades === 'string' ? JSON.parse(plan.actividades) : plan.actividades;
    if (!Array.isArray(actividades) || !actividades.length) throw error(409, 'El plan no tiene un cronograma recuperable.');
    const actualizados = {
      ...campos, nombreInstitucion: valores.detalle.nueva, nombreEntidad: valores.detalle.nueva,
      nombreResponsable: valores.detalle.responsable,
    };
    for (const clave of ['misionVision', 'areasIntervencion', 'ubicacionPoblacion']) {
      const texto = req.body[clave];
      if (typeof texto !== 'string' || !texto.trim()) throw error(400, 'Completa el marco institucional.');
      actualizados[clave] = texto.trim();
    }
    const { nombre: nuevoPlan, pdf } = await crearVersion(trabajo, actualizados, actividades, convenio);
    const nuevoConvenio = randomUUID() + '.pdf';
    for (const [destino, bytes] of [[rutaConvenio(nuevoConvenio), convenio], [rutaPlan(nuevoPlan), pdf]]) {
      await fs.mkdir(path.dirname(destino), { recursive: true });
      await fs.writeFile(destino, bytes, { flag: 'wx', mode: 0o600 });
      escritos.push(destino);
      await leerPdf(destino);
    }

    // No reemplazar el envío original ni recrear actividades, plazos o evidencias.
    await sequelize.transaction(async transaction => {
      const vigente = await cargar(id, transaction);
      validar(vigente, req.body);
      await Procedimiento.create({
        tipo, trabajo_social_id: id, gestor_id: gestorId,
        motivo: valores.motivo, autorizacion: valores.autorizacion,
        detalle: {
          ...valores.detalle, planAnterior: anterior, planNuevo: nuevoPlan,
          convenioAnterior: plan.archivo_convenio, convenioNuevo: nuevoConvenio,
        },
      }, { transaction });
      await vigente.plan.update({ campos: actualizados, archivo_convenio: nuevoConvenio }, { transaction });
      await vigente.trabajo.update({ archivo_plan_social: nuevoPlan }, { transaction });
      confirmando = true;
    });
    res.status(201).json({ message: 'Nueva versión del plan registrada.' });
  } catch (err) {
    if (!confirmando) await Promise.all(escritos.map(f => fs.unlink(f).catch(e => console.error('Archivo no publicado', e.code))));
    responderError(res, err);
  }
}

async function descargar(req, res) {
  try {
    const { registros } = await cargar(req.params.trabajoId);
    const fila = registros.find(r => String(r.id) === req.params.cambioId);
    if (!fila) throw error(404, 'No se encontró esta versión del plan.');
    const nombre = req.params.version === 'anterior' ? detalle(fila).planAnterior : detalle(fila).planNuevo;
    const bytes = await leerPdf(rutaPlan(nombre));
    res.set('Cache-Control', 'private, no-store').type('application/pdf').send(bytes);
  } catch (err) {
    responderError(res, err);
  }
}

module.exports = { listar, consultar, registrar, descargar };
