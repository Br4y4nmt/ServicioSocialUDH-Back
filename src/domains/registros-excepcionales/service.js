const path = require('node:path');
const { validarAutorizacionPdf, conAutorizacion } = require('../documentos/autorizacionPdf');
const { Op } = require('sequelize');
const db = require('../../../config/database');
const { Usuario, Estudiantes, Docentes, LaboresSociales, IntegranteGrupo, TrabajoSocialSeleccionado: Trabajo,
  Facultades, ProgramasAcademicos } = require('../../../models');
const Registro = require('../../../models/RegistroExcepcional');
const Linea = require('../../../models/LineaDeAccion');
const udh = require('../../../services/udhservicenuevo');
const { grupoVigente, estadoVigente } = require('../trabajo-social/services/vigencia');

const carpeta = path.resolve(__dirname, '../../../privado/registros_excepcionales');
const error = (message, status = 400) => Object.assign(new Error(message), { status });
const id = valor => {
  if (!/^[1-9]\d*$/.test(String(valor)) || !Number.isSafeInteger(Number(valor))) {
    throw error('Selecciona un docente, una línea y un servicio válidos.');
  }
  return Number(valor);
};

async function estudiante(codigo) {
  if (typeof codigo !== 'string' || !/^\d{10}$/.test(codigo)) throw error('Ingresa un código de 10 dígitos.');
  const datos = await udh.getDatosAcademicosUDH(codigo);
  if (!datos) throw error('No se pudo validar el código en la UDH. Verifica el código o inténtalo más tarde.', 422);
  if (String(datos.codigo) !== codigo || !datos.nombre_completo || !datos.programa || !datos.facultad ||
      !/^\d{8}$/.test(datos.dni)) throw error('Los datos académicos están incompletos o no coinciden.', 422);
  const anio = Number(codigo.startsWith('1') ? codigo.slice(1, 5) : codigo.slice(0, 4));
  if (anio < 2021 || !(parseInt(datos.ciclo, 10) >= 8)) {
    throw error('Se requiere ingreso desde 2021 y ciclo 8 o superior.', 422);
  }
  const facultad = await Facultades.findOne({ where: { nombre_facultad: datos.facultad } });
  const programa = facultad && await ProgramasAcademicos.findOne({
    where: { id_facultad: facultad.id_facultad, nombre_programa: datos.programa }
  });
  if (!programa) throw error('Verifica la facultad y el programa en el catálogo de la UDH.', 422);
  return { codigo, nombre_completo: datos.nombre_completo, dni: datos.dni, facultad: datos.facultad,
    programa_academico: datos.programa, programa_academico_id: programa.id_programa,
    facultad_id: facultad.id_facultad, email: codigo + '@udh.edu.pe' };
}

async function verificarDisponibilidad({ codigo, email, dni }, transaction) {
  const opciones = transaction ? { transaction, lock: transaction.LOCK.UPDATE } : {};
  const cuentas = await Usuario.findAll({
    ...opciones, attributes: ['id_usuario'], where: { [Op.or]: [{ email }, { dni }] }
  });
  const perfiles = await Estudiantes.findAll({
    ...opciones, attributes: ['id_usuario', 'id_estudiante'], where: { codigo }
  });
  const ids = [...new Set([...cuentas, ...perfiles].map(fila => fila.id_usuario))];
  if (ids.length && await Trabajo.findOne({
    ...opciones, attributes: ['id'], where: { usuario_id: { [Op.in]: ids }, ...estadoVigente() }
  })) {
    throw error('El estudiante ya es responsable de un trabajo social vigente.', 409);
  }
  if (await IntegranteGrupo.findOne({
    ...opciones, attributes: ['id_integrante'], include: [grupoVigente()],
    where: { estudiante_id: perfiles.map(p => p.id_estudiante) }
  })) {
    throw error('El estudiante ya figura como integrante de un grupo de servicio social vigente.', 409);
  }
  if (cuentas.length || perfiles.length) {
    throw error('El estudiante ya está registrado en el sistema. El registro excepcional solo admite estudiantes nuevos.', 409);
  }
}

async function consultar(codigo) {
  const alumno = await estudiante(codigo);
  await verificarDisponibilidad(alumno);
  const docentes = await Docentes.findAll({
    attributes: ['id_docente', 'nombre_docente'],
    where: { programa_academico_id: alumno.programa_academico_id }, order: [['nombre_docente', 'ASC']]
  });
  return { alumno, docentes };
}

async function validarAutorizacion(body, archivo) {
  const motivo = typeof body.motivo === 'string' ? body.motivo.trim() : '';
  const numero = typeof body.numero_autorizacion === 'string' ? body.numero_autorizacion.trim() : '';
  const fecha = body.fecha_autorizacion;
  if (!motivo || motivo.length > 3000 || !numero || numero.length > 100) throw error('Verifica el motivo y el número de autorización.');
  const hoy = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Lima' }).format(new Date());
  if (typeof fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha < '1000-01-01' ||
      fecha > hoy || !Number.isFinite(Date.parse(fecha)) || new Date(fecha).toISOString().slice(0, 10) !== fecha) {
    throw error('Ingresa una fecha de autorización válida que no sea futura.');
  }
  await validarAutorizacionPdf(archivo);
  return { motivo, numero_autorizacion: numero, fecha_autorizacion: fecha };
}

const { inscripcion } = require('../reportes/periodos');

async function registrar(body, archivo, gestorId) {
  const autorizacion = await validarAutorizacion(body, archivo);
  const docente_id = id(body.docente_id);
  const linea_accion_id = id(body.linea_accion_id);
  const labor_social_id = id(body.labor_social_id);
  const alumno = await estudiante(body.codigo);
  try {
    return await conAutorizacion(Registro, carpeta, archivo.buffer, guardar =>
      db.transaction({ isolationLevel: 'READ COMMITTED' }, async transaction => {
        const lectura = { transaction, lock: transaction.LOCK.SHARE };
        const { programa_academico_id, facultad_id } = alumno;
        const docente = await Docentes.findOne({ ...lectura, where: { id_docente: docente_id, programa_academico_id } });
        const labor = await LaboresSociales.findOne({ ...lectura, where: { id_labores: labor_social_id, linea_accion_id } });
        if (!docente || !labor) throw error('El docente o el servicio no corresponde a la selección.');
        // Revalidar dentro de la transacción por si hubo otra alta después de la búsqueda.
        await verificarDisponibilidad(alumno, transaction);
        const periodo = await inscripcion(transaction);
        const { codigo, email, dni, nombre_completo } = alumno;
        const cuenta = await Usuario.create({
          email, dni, rol_id: 3, primera_vez: true, whatsapp: ''
        }, { transaction });
        const usuario_id = cuenta.id_usuario;
        await Estudiantes.crearParaUsuario(cuenta, {
          codigo, nombre_estudiante: nombre_completo, programa_academico_id
        }, transaction);
        const trabajo = await Trabajo.create({ ...periodo, usuario_id, docente_id, programa_academico_id, facultad_id,
          labor_social_id, linea_accion_id, tipo_servicio_social: 'individual', estado_plan_labor_social: 'pendiente'
        }, { transaction });
        return guardar(transaction, { ...autorizacion, gestor_id: gestorId, trabajo_social_id: trabajo.id },
          () => ({ trabajo_social_id: trabajo.id }));
      }));
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError') {
      throw error('El código, correo o DNI ya está registrado. Vuelve a consultar al estudiante.', 409);
    }
    throw err;
  }
}

async function historial() {
  const registros = await Registro.findAll({
    attributes: { exclude: ['documento_autorizacion'] },
    include: [{ association: 'gestor', attributes: ['email'] },
      { association: 'trabajo', attributes: ['estado_plan_labor_social'], include: [
        { model: Estudiantes, attributes: ['codigo', 'nombre_estudiante'] },
        { model: Docentes, attributes: ['nombre_docente'] },
        { model: LaboresSociales, attributes: ['nombre_labores'] }
      ] }],
    order: [['id_registro_excepcional', 'DESC']]
  });
  return registros.map(row => {
    const r = row.get({ plain: true });
    const trabajo = r.trabajo;
    return { ...r, trabajo: undefined, estado: trabajo?.estado_plan_labor_social,
      alumno: trabajo?.Estudiante, docente: trabajo?.Docente?.nombre_docente,
      servicio: trabajo?.LaboresSociale?.nombre_labores };
  });
}

async function documento(registroId) {
  const registro = await Registro.findByPk(id(registroId));
  if (!registro || !/^[a-f0-9-]{36}\.pdf$/.test(registro.documento_autorizacion)) throw error('Documento no encontrado.', 404);
  return path.join(carpeta, registro.documento_autorizacion);
}

async function catalogo() {
  const lineas = await Linea.findAll({ order: [['nombre_linea', 'ASC']] });
  const labores = await LaboresSociales.findAll({ attributes: ['id_labores','nombre_labores','linea_accion_id'], order: [['nombre_labores','ASC']] });
  return { lineas, labores };
}

module.exports = { registrar, consultar, historial, documento, catalogo, validarAutorizacion };
