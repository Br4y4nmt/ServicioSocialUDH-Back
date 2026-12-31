const Procedimiento = require('../../../../models/ProcedimientoSSU');
const Usuario = require('../../../../models/Usuario');
const Trabajo = require('../../../../models/TrabajoSocialSeleccionado');
const { leerPdf } = require('../../documentos/validaciones');
const { rutaPlan } = require('../../plan/services/versionPlan');
const { entrega } = require('../utils/plazos');

const tipo = 'modificacion_fechas';
const detalle = fila => typeof fila.detalle === 'string' ? JSON.parse(fila.detalle) : fila.detalle;

function bloqueo(trabajo, plan, fila, tieneFotos = false) {
  if (trabajo.estado_plan_labor_social !== 'aceptado' || trabajo.conformidad_plan_social !== 'aceptado') {
    return 'El plan debe estar aprobado.';
  }
  if (['solicitada', 'aprobada'].includes(trabajo.solicitud_termino) ||
      trabajo.estado_informe_final === 'aprobado' || trabajo.certificado_final) {
    return 'El trabajo está en proceso de término o ya concluyó.';
  }
  if (!trabajo.archivo_plan_social || !plan?.archivo_convenio || !plan.campos?.periodoEstimado) {
    return 'El expediente no tiene los datos o el convenio necesarios para actualizar el plan.';
  }
  if (!fila) return '';
  if (tieneFotos || fila.fecha_fin || fila.fecha_observacion || ['aprobado', 'observado'].includes(fila.estado)) {
    return 'Esta actividad ya registra una entrega o revisión.';
  }
  const { limite } = entrega(fila);
  if (limite && new Date() > limite) return 'El plazo venció. Utiliza la habilitación excepcional de evidencias.';
  return '';
}

function version(trabajo, plan) {
  return [trabajo.id, trabajo.archivo_plan_social, plan?.version].join(':');
}

async function historial(id) {
  const filas = await Procedimiento.findAll({
    where: { tipo, trabajo_social_id: id }, order: [['id', 'DESC']],
  });
  if (!filas.length) return [];
  const gestores = await Usuario.findAll({
    where: { id_usuario: filas.map(f => f.gestor_id) }, attributes: ['id_usuario', 'email'],
  });
  const correos = new Map(gestores.map(u => [u.id_usuario, u.email]));
  return filas.map(f => {
    const { anterior, nueva } = detalle(f);
    return { id: f.id, anterior, nueva, fecha: f.fecha, motivo: f.motivo,
      autorizacion: f.autorizacion, gestor: correos.get(f.gestor_id) || 'Usuario #' + f.gestor_id };
  });
}

async function descargar(req, res) {
  try {
    const fila = await Procedimiento.findOne({ where: { tipo, id: req.params.id } });
    if (!fila || !await Trabajo.findByPk(fila.trabajo_social_id, { attributes: ['id'] })) {
      return res.status(404).json({ message: 'No se encontró el cambio solicitado.' });
    }
    const datos = detalle(fila);
    const archivo = req.params.version === 'anterior' ? datos.planAnterior : datos.planNuevo;
    const contenido = await leerPdf(rutaPlan(archivo));
    res.set('Cache-Control', 'private, no-store').type('application/pdf').send(contenido);
  } catch (error) {
    res.status(error.status || 500).json({ message: 'No se pudo descargar la versión del plan.' });
  }
}

module.exports = { tipo, bloqueo, version, historial, descargar };
