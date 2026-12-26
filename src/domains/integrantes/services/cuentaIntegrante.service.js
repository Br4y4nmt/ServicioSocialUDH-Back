const { Op } = require('sequelize');
const { Usuario, Estudiantes, Facultades, ProgramasAcademicos, IntegranteGrupo, TrabajoSocialSeleccionado } = require('../../../../models');
const { grupoVigente, estadoVigente } = require('../../trabajo-social/services/vigencia');

function conflicto(codigo, motivo) {
  return Object.assign(new Error('Código ' + codigo + '. ' + motivo), { status: 409, statusCode: 409 });
}

async function asegurarCuenta(datos, transaction) {
  const codigo = String(datos.codigo).trim();
  const email = codigo + '@udh.edu.pe';
  const dni = String(datos.dni).trim();
  if (!/^\d{10}$/.test(codigo) || !/^\d{8}$/.test(dni)) {
    throw conflicto(codigo, 'Verifica el código y el DNI con la universidad.');
  }
  const opciones = { transaction, lock: transaction.LOCK.UPDATE };
  const cuentas = await Usuario.findAll({
    where: { [Op.or]: [{ email }, { dni }] }, ...opciones
  });
  const [usuario] = cuentas;
  if (cuentas.length > 1 || (usuario && (usuario.rol_id !== 3 ||
      usuario.email.toLowerCase() !== email || usuario.dni !== dni))) {
    throw conflicto(codigo, 'El correo, DNI o rol no coincide con la cuenta registrada. Consulta con el gestor.');
  }
  const condiciones = [{ codigo }];
  if (usuario) condiciones.push({ id_usuario: usuario.id_usuario });
  const perfiles = await Estudiantes.findAll({ where: { [Op.or]: condiciones }, attributes: ['id_estudiante', 'id_usuario', 'codigo'], ...opciones });
  if (perfiles.length) {
    const perfil = perfiles[0];
    if (perfiles.length !== 1 || !usuario || perfil.id_usuario !== usuario.id_usuario ||
        perfil.codigo !== codigo) {
      throw conflicto(codigo, 'Los datos no coinciden con el perfil registrado. Consulta con el gestor.');
    }
    return perfil;
  }

  const facultad = await Facultades.findOne({
    where: { nombre_facultad: datos.facultad.trim() }, transaction
  });
  const programa = facultad && await ProgramasAcademicos.findOne({
    where: { id_facultad: facultad.id_facultad, nombre_programa: datos.programa_academico.trim() }, transaction
  });
  if (!programa) throw conflicto(codigo, 'Revisa la facultad y el programa académico en el catálogo del sistema.');

  try {
    const cuenta = usuario || await Usuario.create({
      email, dni, rol_id: 3, primera_vez: true, whatsapp: ''
    }, { transaction });
    const perfil = await Estudiantes.crearParaUsuario(cuenta, {
      codigo, nombre_estudiante: datos.nombre_completo,
      programa_academico_id: programa.id_programa
    }, transaction);
    return perfil;
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      throw conflicto(codigo, 'El correo, código o DNI ya figura en otra cuenta. Revisa el registro.');
    }
    throw error;
  }
}

// El perfil queda bloqueado hasta que se confirma el trabajo y sus integrantes.
async function prepararIntegrante(registro, transaction) {
  const perfil = await asegurarCuenta(registro, transaction);
  const estudiante_id = perfil.id_estudiante;
  const responsable = await TrabajoSocialSeleccionado.findOne({
    where: { usuario_id: perfil.id_usuario, ...estadoVigente() },
    attributes: ['id'], transaction
  });
  if (responsable) throw conflicto(perfil.codigo, 'El estudiante ya figura como responsable de un trabajo social vigente.');

  const existente = await IntegranteGrupo.findOne({
    include: [grupoVigente()],
    where: { estudiante_id },
    attributes: ['trabajo_social_id'], transaction
  });
  if (existente) {
    throw conflicto(perfil.codigo, existente.trabajo_social_id === registro.trabajo_social_id
      ? 'El estudiante ya pertenece a este grupo.'
      : 'El estudiante ya pertenece a otro grupo.');
  }
  return { trabajo_social_id: registro.trabajo_social_id, estudiante_id };
}

module.exports = { prepararIntegrante };
