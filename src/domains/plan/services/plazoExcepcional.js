const { Transaction, UniqueConstraintError } = require('sequelize');
const {
  TrabajoSocialSeleccionado: Trabajo, Estudiantes: Estudiante, IntegranteGrupo: Integrante,
  AutorizacionDosMeses: Autorizacion, AutorizacionDosMesesDetalle: Detalle
} = require('../../../../models');
const { estadoVigente } = require('../../trabajo-social/services/vigencia');
const { DOS_MESES, limpiarTexto, hoyLima, fechaValida } = require('./reglasPlan');

const fallo = (status, message) => Object.assign(new Error(message), { status });
const camposEstudiante = ['id_estudiante', 'codigo', 'nombre_estudiante'];
const registroActual = (trabajo, transaction) => Autorizacion.findOne({
  where: { trabajo_social_id: trabajo.id, vigente: true },
  include: [{ association: 'detalles', include: [{ association: 'estudiante', attributes: camposEstudiante }] }],
  transaction
});

function persona(estudiante, rol) {
  return { estudiante_id: estudiante.id_estudiante, rol, codigo: estudiante.codigo, nombre: estudiante.nombre_estudiante };
}

async function participantes(trabajo, estudiante, transaction) {
  if (!estudiante) return [];
  const filas = await Integrante.findAll({
    attributes: ['estudiante_id'], where: { trabajo_social_id: trabajo.id },
    include: [{ association: 'estudiante', attributes: camposEstudiante }], transaction,
    order: [['id_integrante', 'ASC']]
  });
  if ((trabajo.tipo_servicio_social === 'grupal') !== Boolean(filas.length) || filas.some(f => !f.estudiante)) return [];
  const lista = [persona(estudiante, 'responsable'), ...filas.map(f => persona(f.estudiante, 'integrante'))];
  return new Set(lista.map(p => p.estudiante_id)).size === lista.length ? lista : [];
}

function cumple(evaluacion) {
  return evaluacion?.cursos_culminados === true && evaluacion.solo_ssu_pendiente === true;
}

// La interfaz confirma por codigo. Los identificadores y roles se obtienen del expediente.
function confirmados(personas, evaluados) {
  if (!Array.isArray(evaluados) || evaluados.length !== personas.length || !evaluados.every(cumple)) return false;
  const codigos = new Set(evaluados.map(e => e.codigo));
  return codigos.size === personas.length && personas.every(p => codigos.has(p.codigo));
}

function coincideGrupo(personas, registro) {
  if (!personas.length || personas.length !== registro.detalles.length) return false;
  const porId = new Map(registro.detalles.map(d => [d.estudiante_id, d]));
  return personas.every(p => {
    const detalle = porId.get(p.estudiante_id);
    return cumple(detalle) && detalle.rol === p.rol && detalle.estudiante != null;
  });
}

function presentar(registro, personas) {
  const { detalles, ...cabecera } = registro.toJSON();
  const porId = new Map(detalles.map(d => [d.estudiante_id, d]));
  const evaluados = personas.map(({ estudiante_id, ...datos }) => {
    const { cursos_culminados, solo_ssu_pendiente } = porId.get(estudiante_id);
    return { ...datos, cursos_culminados, solo_ssu_pendiente };
  });
  return { ...cabecera, evaluados };
}

async function autorizado(trabajo, transaction) {
  if (!trabajo || trabajo.anulado_en || trabajo.estado_plan_labor_social === 'rechazado') return false;
  const registro = await registroActual(trabajo, transaction);
  if (!registro || registro.fecha_autorizacion > hoyLima()) return false;
  const estudiante = await Estudiante.findOne({ where: { id_usuario: trabajo.usuario_id }, attributes: camposEstudiante, transaction });
  return coincideGrupo(await participantes(trabajo, estudiante, transaction), registro);
}

async function exigirPlazo(trabajo, periodo, transaction) {
  if (limpiarTexto(periodo) !== DOS_MESES) return false;
  if (!await autorizado(trabajo, transaction)) {
    throw fallo(403, 'El plazo de dos meses requiere autorización vigente para todos los participantes.');
  }
  return true;
}

async function consultar(codigo, transaction) {
  if (typeof codigo !== 'string' || !/^\d{10}$/.test(codigo)) throw fallo(400, 'Ingresa un código de 10 dígitos.');
  const estudiante = await Estudiante.findOne({ where: { codigo }, transaction });
  const trabajo = estudiante && await Trabajo.findOne({
    where: { usuario_id: estudiante.id_usuario, ...estadoVigente() },
    transaction, lock: transaction?.LOCK.UPDATE,
  });
  if (!trabajo) throw fallo(422, 'El estudiante no tiene un trabajo vigente como responsable.');
  const personas = await participantes(trabajo, estudiante, transaction);
  if (!personas.length) throw fallo(409, 'Revisa la modalidad y los integrantes del trabajo.');
  const registro = await registroActual(trabajo, transaction);
  if (registro && (!coincideGrupo(personas, registro) || registro.fecha_autorizacion > hoyLima())) {
    throw fallo(409, 'La autorización no coincide con el expediente vigente. Revisa los participantes y la fecha.');
  }
  if (!registro && (trabajo.archivo_plan_social || trabajo.conformidad_plan_social)) {
    throw fallo(409, 'El plan ya fue presentado. No se puede autorizar un cambio de plazo.');
  }
  return { trabajoId: trabajo.id, personas, codigo, nombre: estudiante.nombre_estudiante,
    registro: registro ? presentar(registro, personas) : null };
}

async function autorizar(datos, gestorId) {
  const numero = limpiarTexto(datos.numero_autorizacion);
  const motivo = limpiarTexto(datos.motivo);
  const fecha = datos.fecha_autorizacion;
  if (!numero || numero.length > 100 || !motivo || motivo.length > 2000 ||
      typeof fecha !== 'string' || !fechaValida(fecha) || fecha > hoyLima()) {
    throw fallo(400, 'Revisa el número, la fecha de autorización y el motivo.');
  }
  if (datos.evaluado !== true) {
    throw fallo(400, 'Confirma la evaluación, los cursos culminados y que solo está pendiente el SSU.');
  }
  try {
    return await Trabajo.sequelize.transaction({ isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED }, async transaction => {
      const caso = await consultar(datos.codigo, transaction);
      if (caso.trabajoId !== datos.trabajoId || caso.registro) {
        throw fallo(409, 'El trabajo cambió o ya fue autorizado. Vuelve a consultar el código.');
      }
      if (!confirmados(caso.personas, datos.evaluados)) {
        throw fallo(422, 'Verifica que todos hayan terminado sus cursos y solo tengan pendiente el SSU.');
      }
      const cabecera = await Autorizacion.create({
        trabajo_social_id: caso.trabajoId, gestor_id: gestorId,
        numero_autorizacion: numero, fecha_autorizacion: fecha, motivo
      }, { transaction });
      await Detalle.bulkCreate(caso.personas.map(({ estudiante_id, rol }) => ({
        autorizacion_id: cabecera.id, estudiante_id, rol,
        cursos_culminados: true, solo_ssu_pendiente: true
      })), { transaction, validate: true });
      return presentar(await registroActual({ id: caso.trabajoId }, transaction), caso.personas);
    });
  } catch (error) {
    if (error instanceof UniqueConstraintError) throw fallo(409, 'Ya existe una autorización o evaluación para este registro.');
    throw error;
  }
}

async function consultarPropio(req, res) {
  try {
    const id = Number(req.params.trabajoId);
    if (!Number.isSafeInteger(id) || id < 1) return res.sendStatus(400);
    const trabajo = await Trabajo.findOne({ where: { id, usuario_id: req.user.id } });
    if (!trabajo) return res.sendStatus(403);
    res.set('Cache-Control', 'private, no-store').json({ autorizado: await autorizado(trabajo) });
  } catch {
    res.status(503).json({ message: 'No se pudo verificar la autorización de dos meses.' });
  }
}

module.exports = { consultar, autorizar, exigirPlazo, consultarPropio };
