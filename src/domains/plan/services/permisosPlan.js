const Docentes = require('../../../../models/Docentes');
const { buscarMembresia } = require('../../integrantes/services/miGrupo.service');

const denegar = () => { throw Object.assign(new Error('No tienes permiso para este plan.'), { status: 403 }); };

async function verificarSupervisor(trabajo, rol, usuarioId, transaction) {
  if (!usuarioId) denegar();
  if (rol === 'gestor-udh') return;
  if (rol !== 'docente supervisor' || !await Docentes.findOne({
    where: { id_docente: trabajo.docente_id, id_usuario: usuarioId }, attributes: ['id_docente'], transaction,
  })) denegar();
}

async function verificarLectura(trabajo, user) {
  const usuario = user?.id || user?.id_usuario;
  if (!usuario || !trabajo) denegar();
  if (user.rol !== 'alumno') return verificarSupervisor(trabajo, user.rol, usuario);
  if (Number(trabajo.usuario_id) === Number(usuario)) return;
  const grupo = await buscarMembresia(usuario);
  if (!grupo || Number(grupo.id) !== Number(trabajo.id)) denegar();
}

function validarTransicion(trabajo, destino) {
  const origen = destino === 'pendiente' ? 'aceptado' : 'pendiente';
  if (trabajo.estado_plan_labor_social !== 'aceptado' || !trabajo.archivo_plan_social ||
      trabajo.conformidad_plan_social !== origen) {
    throw Object.assign(new Error('El plan no admite este cambio. Actualiza la lista.'), { status: 409 });
  }
}

module.exports = { verificarSupervisor, verificarLectura, validarTransicion };
