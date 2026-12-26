const { createHash, randomUUID } = require('node:crypto');
const { DataTypes, Op, UniqueConstraintError, QueryTypes } = require('sequelize');
const db = require('../../../config/database');

const Tarea = db.define('RecuperacionDocumento', {
  trabajo_id: { type: DataTypes.INTEGER, primaryKey: true },
  campo: { type: DataTypes.STRING(48), primaryKey: true },
  usuario_id: DataTypes.INTEGER,
  solicitud: DataTypes.JSON,
  huella: DataTypes.CHAR(64),
  reserva: DataTypes.CHAR(36),
  revisar_en: DataTypes.DATE,
  intentos: DataTypes.INTEGER.UNSIGNED,
  creado_en: DataTypes.DATE,
}, { tableName: 'recuperacion_documentos_ssu', timestamps: false });

const conflicto = mensaje => Object.assign(new Error(mensaje), { status: 409, statusCode: 409 });
const vencimiento = () => db.literal('DATE_ADD(UTC_TIMESTAMP(), INTERVAL 5 MINUTE)');
const vencidas = () => ({ revisar_en: { [Op.lte]: db.literal('UTC_TIMESTAMP()') } });
const clave = t => ({ trabajo_id: t.trabajo_id, campo: t.campo, reserva: t.reserva });

function huella({ datos, trabajo }) {
  return createHash('sha256').update(JSON.stringify([
    datos, trabajo.updatedAt, trabajo.archivo_plan_social, trabajo.informe_final_pdf,
    trabajo.solicitud_termino, trabajo.estado_plan_labor_social, trabajo.conformidad_plan_social,
  ])).digest('hex');
}

async function registrar(config, solicitud, actual) {
  const { administrativo, tipo, codigos, motivo, autorizacion, usuarioId } = solicitud;
  try {
    return await Tarea.create({
      trabajo_id: actual.trabajo.id, campo: config.campo, usuario_id: usuarioId,
      solicitud: administrativo ? { administrativo, tipo, codigos, motivo, autorizacion } : {},
      huella: huella(actual), reserva: randomUUID(), revisar_en: vencimiento(), intentos: 0,
    });
  } catch (e) {
    if (e instanceof UniqueConstraintError) throw conflicto('Ya hay una emisión en curso. Actualiza el estado en unos minutos.');
    throw e;
  }
}

function verificar(tarea, actual) {
  if (tarea.huella !== huella(actual)) throw conflicto('El expediente cambió. Revisa los datos y solicita nuevamente la emisión.');
}

async function verificarRol(config, solicitud, transaction) {
  const rol = config.esCarta && !solicitud.administrativo ? 'docente supervisor' : 'gestor-udh';
  const filas = await db.query(`SELECT u.id_usuario FROM usuario u JOIN roles r ON u.rol_id = r.id_rol
    WHERE u.id_usuario = :usuario AND r.nombre_rol = :rol` + (transaction ? ' FOR UPDATE' : ''), {
    replacements: { usuario: solicitud.usuarioId, rol }, type: QueryTypes.SELECT, transaction, useMaster: true,
  });
  if (!filas.length) throw conflicto('El usuario ya no tiene permisos para emitir este documento.');
}

// La publicación y la retirada de la tarea se confirman en la misma transacción.
async function completar(tarea, transaction) {
  const n = await Tarea.destroy({ where: clave(tarea), transaction });
  if (!n) throw conflicto('La emisión ya fue retomada por otro proceso.');
}

function mantenerReserva(tarea) {
  const timer = setInterval(() => {
    Tarea.update({ revisar_en: vencimiento() }, { where: clave(tarea) })
      .catch(error => console.error('No se pudo renovar la emisión', error.name));
  }, 60000);
  timer.unref();
  return timer;
}

async function ejecutarConReserva(config, solicitud, ejecutar, pendiente) {
  const contexto = { tarea: pendiente, timer: pendiente && mantenerReserva(pendiente) };
  try {
    if (pendiente) await verificarRol(config, solicitud);
    const respuesta = await ejecutar(config, solicitud, contexto);
    if (respuesta.reutilizado && contexto.tarea) await Tarea.destroy({ where: clave(contexto.tarea) });
    return respuesta;
  } catch (error) {
    const tarea = contexto.tarea;
    if (tarea) {
      const estado = error.status || error.statusCode;
      // No repetir solicitudes rechazadas ni operaciones que ya devolvieron error al solicitante.
      if (!pendiente || (estado >= 400 && estado < 500) || tarea.intentos >= 3) {
        await Tarea.destroy({ where: clave(tarea) }).catch(e => console.error('Error al cerrar emisión', e.name));
      }
    }
    throw error;
  } finally {
    clearInterval(contexto.timer);
  }
}

async function recuperar(emitir, configuraciones) {
  const baseUrl = process.env.BASE_URL?.replace(/\/+$/, '');
  if (!baseUrl) return;
  const pendientes = await Tarea.findAll({ where: vencidas(), order: [['revisar_en', 'ASC']], limit: 10 });
  for (const fila of pendientes) {
    const config = configuraciones.find(c => c.campo === fila.campo);
    if (!config) continue;
    if (fila.intentos >= 3) {
      await Tarea.destroy({ where: { ...clave(fila), ...vencidas() } });
      console.error('Emisión requiere revisión manual', fila.trabajo_id, fila.campo);
      continue;
    }
    const datos = typeof fila.solicitud === 'string' ? JSON.parse(fila.solicitud) : fila.solicitud;
    const { lotesInterrumpidos = [], ...solicitud } = datos;
    const lotes = [...lotesInterrumpidos, fila.reserva];
    const reserva = randomUUID();
    const [n] = await Tarea.update({
      solicitud: { ...solicitud, lotesInterrumpidos: lotes },
      reserva, revisar_en: vencimiento(), intentos: fila.intentos + 1,
    }, { where: { ...clave(fila), ...vencidas() } });
    if (!n) continue;
    const tarea = { ...fila.get({ plain: true }), lotes, reserva, intentos: fila.intentos + 1 };
    try {
      await emitir(config, { ...solicitud, trabajoId: fila.trabajo_id, usuarioId: fila.usuario_id, baseUrl }, tarea);
    } catch (error) {
      console.error('Recuperación de documento', fila.trabajo_id, fila.campo, error.status || error.name);
    }
  }
}

function iniciarRecuperacion() {
  const { emitir } = require('./emitir');
  const configs = [
    require('../cartas-aceptacion/services/aceptarDesignacion.service').config,
    require('../cartas-termino/services/aprobarCartaTermino.service').config,
    require('../certificados-finales/services/generarCertificadoFinal.service').config,
  ];
  async function ciclo() {
    try { await recuperar(emitir, configs); }
    catch (e) { console.error('Recuperación de emisiones pendiente', e.original?.code || e.name); }
    finally { setTimeout(ciclo, 60000).unref(); }
  }
  ciclo();
}

module.exports = { mantenerReserva, registrar, verificar, verificarRol, completar, ejecutarConReserva, recuperar, iniciarRecuperacion };
