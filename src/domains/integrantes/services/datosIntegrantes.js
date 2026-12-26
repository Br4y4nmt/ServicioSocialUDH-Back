const { programaConFacultad } = require('../../estudiantes/services/programaConFacultad');
const { IntegranteGrupo } = require('../../../../models');

function incluirEstudiante({ detalle = false, incluirCelular = false } = {}) {
  return {
    association: 'estudiante',
    required: false,
    attributes: ['codigo', 'nombre_estudiante', ...(detalle ? ['programa_academico_id'] : [])],
    include: detalle ? [
      { association: 'Usuario', attributes: incluirCelular ? ['email', 'dni', 'whatsapp'] : ['email', 'dni'] },
      programaConFacultad()
    ] : []
  };
}

// Respetar los nombres de campo de cada vista sin devolver los objetos de cuenta.
function datosIntegrante(fila) {
  const { estudiante, estudiante_id, ...datos } = fila.get({ plain: true });

  if (!estudiante_id || !estudiante) {
    throw Object.assign(new Error('No se encontró el perfil vinculado al integrante.'), { status: 409, statusCode: 409 });
  }
  datos.codigo = estudiante.codigo;
  datos.nombre_completo = estudiante.nombre_estudiante;
  if ('Usuario' in estudiante) {
    datos.dni = estudiante.Usuario?.dni ?? null;
    datos.correo_institucional = estudiante.Usuario?.email ?? null;
    if ('whatsapp' in (estudiante.Usuario || {})) datos.celular = estudiante.Usuario.whatsapp || null;
  }
  if ('programa' in estudiante) datos.facultad = estudiante.programa?.Facultade?.nombre_facultad ?? null;
  if ('programa' in estudiante) datos.programa_academico = estudiante.programa?.nombre_programa ?? null;
  return datos;
}

async function agruparIntegrantes(ids, { incluirCelular = false } = {}) {
  const grupos = {};
  if (!ids.length) return grupos;
  const filas = await IntegranteGrupo.findAll({
    where: { trabajo_social_id: ids },
    include: [incluirEstudiante({ detalle: true, incluirCelular })],
    order: [['trabajo_social_id', 'ASC'], ['id_integrante', 'ASC']]
  });
  for (const fila of filas) {
    const id = fila.trabajo_social_id;
    if (!grupos[id]) grupos[id] = [];
    grupos[id].push(datosIntegrante(fila));
  }
  return grupos;
}

function datosConIdEstudiante(fila) {
  return { estudiante_id: fila.estudiante_id, ...datosIntegrante(fila) };
}

module.exports = { datosConIdEstudiante, incluirEstudiante, datosIntegrante, agruparIntegrantes };
