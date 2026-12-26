const { incluirEstudiante, datosIntegrante } = require('./datosIntegrantes');
const { Op } = require('sequelize');
const { getTrabajoSocialByUsuario } = require('../../trabajo-social/services/getTrabajoSocialByUsuario.service');
const { Estudiantes, IntegranteGrupo, Facultades, ProgramasAcademicos } = require('../../../../models');
const { grupoVigente } = require('../../trabajo-social/services/vigencia');

async function buscarMembresia(usuarioId, transaction) {
  const estudiante = await Estudiantes.findOne({
    transaction, where: { id_usuario: usuarioId }, attributes: ['id_estudiante'],
    include: [{ association: 'Usuario', attributes: ['email'], required: true }]
  });
  if (!estudiante) return null;

  const trabajo = grupoVigente();
  const miembro = await IntegranteGrupo.findOne({
    transaction, attributes: ['trabajo_social_id'],
    where: { estudiante_id: estudiante.id_estudiante },
    include: [{
      ...trabajo, attributes: ['id', 'usuario_id'],
      where: { ...trabajo.where, tipo_servicio_social: 'grupal', usuario_id: { [Op.ne]: usuarioId } }
    }],
    order: [['trabajo_social_id', 'DESC']]
  });
  if (!miembro) return null;

  return miembro.trabajoSocial;
}

async function miGrupo(usuarioId) {
  const trabajo = await buscarMembresia(usuarioId);
  if (!trabajo) return null;
  const plan = await getTrabajoSocialByUsuario(trabajo.usuario_id, trabajo.id);
  if (!plan || plan.estado_plan_labor_social === 'rechazado') return null;
  const [responsable, integrantes, facultad, programa] = await Promise.all([
    Estudiantes.findOne({
      where: { id_usuario: trabajo.usuario_id }, attributes: ['nombre_estudiante', 'codigo']
    }),
    IntegranteGrupo.findAll({
      where: { trabajo_social_id: trabajo.id }, attributes: ['estudiante_id'],
      include: [incluirEstudiante()], order: [['id_integrante', 'ASC']]
    }),
    Facultades.findOne({ where: { id_facultad: plan.facultad_id }, attributes: ['nombre_facultad'] }),
    ProgramasAcademicos.findOne({ where: { id_programa: plan.programa_academico_id }, attributes: ['nombre_programa'] })
  ]);
  return {
    plan, integrantes: integrantes.map(datosIntegrante),
    nombre_responsable: responsable?.nombre_estudiante || null,
    codigo_responsable: responsable?.codigo || null,
    facultad: facultad?.nombre_facultad,
    programa: programa?.nombre_programa
  };
}

module.exports = { miGrupo, buscarMembresia };
