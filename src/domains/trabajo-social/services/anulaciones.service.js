const { incluirEstudiante, datosIntegrante } = require('../../integrantes/services/datosIntegrantes');
const sequelize = require('../../../../config/database');
const Trabajo = require('../../../../models/TrabajoSocialSeleccionado');
const Estudiante = require('../../../../models/Estudiantes');
const Integrante = require('../../../../models/IntegranteGrupo');
const Usuario = require('../../../../models/Usuario');
const Procedimiento = require('../../../../models/ProcedimientoSSU');

const tipo = 'anulacion_registro';

function error(status, mensaje) {
  return Object.assign(new Error(mensaje), { status });
}

async function anularRegistro({ trabajoId, gestorId, motivo, autorizacion }) {
  const id = Number(trabajoId);
  if (![id, Number(gestorId)].every(n => Number.isSafeInteger(n) && n > 0)) {
    throw error(400, 'Identificador de trabajo o gestor inválido.');
  }
  if (typeof motivo !== 'string' || !motivo.trim() || motivo.trim().length > 1000 ||
      typeof autorizacion !== 'string' || !autorizacion.trim() || autorizacion.trim().length > 255) {
    throw error(400, 'Indica el motivo y la referencia de la autorización de SSU.');
  }

  return sequelize.transaction(async transaction => {
    const trabajo = await Trabajo.findByPk(id, { paranoid: false, transaction, lock: transaction.LOCK.UPDATE });
    if (!trabajo) throw error(404, 'Registro no encontrado.');
    if (trabajo.anulado_en) throw error(409, 'El registro ya fue anulado.');
    const responsable = await Estudiante.findOne({
      where: { id_usuario: trabajo.usuario_id }, attributes: ['nombre_estudiante', 'codigo'], transaction, raw: true,
    });
    const filas = await Integrante.findAll({
      where: { trabajo_social_id: id }, attributes: ['estudiante_id'],
      include: [incluirEstudiante()], transaction,
    });
    const integrantes = filas.map(datosIntegrante);
    const fecha = new Date();
    await Procedimiento.create({
      tipo, trabajo_social_id: id, gestor_id: gestorId, fecha,
      motivo: motivo.trim(), autorizacion: autorizacion.trim(),
      detalle: {
        responsable: responsable?.nombre_estudiante || 'Usuario #' + trabajo.usuario_id,
        codigo: responsable?.codigo, integrantes, modalidad: trabajo.tipo_servicio_social,
        solicitud: trabajo.estado_plan_labor_social, plan: trabajo.conformidad_plan_social,
        termino: trabajo.solicitud_termino, informe: trabajo.estado_informe_final,
      },
    }, { transaction });
    // La marca de anulación conserva el estado académico y todas las relaciones.
    trabajo.setDataValue('anulado_en', fecha);
    await trabajo.save({ fields: ['anulado_en'], transaction });
    return { message: 'Registro anulado. El expediente se conserva en el historial.', trabajo_id: id };
  });
}

async function historialAnulaciones(req, res) {
  try {
    const pagina = Math.min(100000, Math.max(1, parseInt(req.query.pagina, 10) || 1));
    const { rows, count } = await Procedimiento.findAndCountAll({
      where: { tipo }, order: [['id', 'DESC']], limit: 10, offset: (pagina - 1) * 10,
    });
    const gestores = await Usuario.findAll({
      where: { id_usuario: rows.map(r => r.gestor_id) }, attributes: ['id_usuario', 'email'],
    });
    const correos = new Map(gestores.map(g => [g.id_usuario, g.email]));
    const registros = rows.map(r => ({
      id: r.id, trabajo: r.trabajo_social_id, gestor: correos.get(r.gestor_id) || 'Usuario #' + r.gestor_id,
      fecha: r.fecha, motivo: r.motivo, autorizacion: r.autorizacion,
      detalle: typeof r.detalle === 'string' ? JSON.parse(r.detalle) : r.detalle,
    }));
    res.set('Cache-Control', 'no-store').json({ registros, total: count, paginas: Math.ceil(count / 10) });
  } catch (err) {
    console.error('Error al consultar anulaciones:', err);
    res.status(500).json({ message: 'No se pudo consultar el historial de anulaciones.' });
  }
}

module.exports = { anularRegistro, historialAnulaciones };
