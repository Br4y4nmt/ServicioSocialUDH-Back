const { exigirPlazo } = require('./plazoExcepcional');
const { estadoVigente } = require('../../trabajo-social/services/vigencia');
const TrabajoSocialSeleccionado = require('../../../../models/TrabajoSocialSeleccionado');
const Estudiantes = require('../../../../models/Estudiantes');
const Facultades = require('../../../../models/Facultades');
const ProgramasAcademicos = require('../../../../models/ProgramasAcademicos');
const LaboresSociales = require('../../../../models/LaboresSociales');
const LineaDeAccion = require('../../../../models/LineaDeAccion');
const { campos, limpiarTexto, normalizarActividad, validarPlan } = require('./reglasPlan');

const crearError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const obtenerActividades = (value) => {
  if (Array.isArray(value)) {
    return value;
  }

  if (!value) {
    return [];
  }

  try {
    const actividades = JSON.parse(value);

    if (!Array.isArray(actividades)) {
      throw new Error();
    }

    return actividades;
  } catch {
    throw crearError(
      400,
      'El formato de las actividades no es válido'
    );
  }
};

const validarAnexoPdf = (file) => {
  if (!file?.buffer?.length) {
    throw crearError(
      400,
      'Debes adjuntar el Convenio de Cooperación Institucional'
    );
  }

  const encabezado = file.buffer
    .subarray(0, 5)
    .toString('ascii');

  if (encabezado !== '%PDF-') {
    throw crearError(
      400,
      'El archivo anexo debe ser un PDF válido'
    );
  }

  return file.buffer;
};

const obtenerDatosPlan = async (
  usuarioId,
  body,
  trabajoId
) => {
  const trabajo =
    await TrabajoSocialSeleccionado.findOne({
      where: {
        ...estadoVigente(),
        ...(trabajoId ? { id: trabajoId } : {}),
        usuario_id: usuarioId,
      },
    });

  if (!trabajo) {
    throw crearError(
      404,
      'No se encontró un trabajo social para el usuario'
    );
  }

  const [
    estudiante,
    facultad,
    programa,
    laborSocial,
    lineaAccion,
  ] = await Promise.all([
    Estudiantes.findOne({
      attributes: ['nombre_estudiante', 'codigo'],
      where: {
        id_usuario: usuarioId,
      },
    }),
    Facultades.findByPk(
      trabajo.facultad_id
    ),
    ProgramasAcademicos.findByPk(
      trabajo.programa_academico_id
    ),
    LaboresSociales.findByPk(
      trabajo.labor_social_id
    ),
    LineaDeAccion.findByPk(
      trabajo.linea_accion_id
    ),
  ]);

  if (!estudiante) {
    throw crearError(
      404,
      'No se encontraron los datos del estudiante'
    );
  }

  if (!facultad) {
    throw crearError(
      404,
      'No se encontró la facultad del estudiante'
    );
  }

  if (!programa) {
    throw crearError(
      404,
      'No se encontró el programa académico del estudiante'
    );
  }

  if (!laborSocial) {
    throw crearError(
      404,
      'No se encontró la labor social seleccionada'
    );
  }

  if (!lineaAccion) {
    throw crearError(
      404,
      'No se encontró la línea de acción'
    );
  }

  return {
    trabajo,
    data: {
      nombreFacultad:
        facultad.nombre_facultad || '',
      nombrePrograma:
        programa.nombre_programa || '',
      nombreLaborSocial:
        laborSocial.nombre_labores || '',
      nombreCompleto:
        estudiante.nombre_estudiante || '',
      codigoUniversitario:
        estudiante.codigo || '',
      lineaAccion:
        lineaAccion.nombre_linea || '',
      ...Object.fromEntries(Object.keys(campos).map(campo => [campo, limpiarTexto(body[campo])])),
    },
  };
};

async function prepararPlan(usuarioId, body, file) {
  const anexoPdf = validarAnexoPdf(file);
  const actividadesValidadas = obtenerActividades(body.actividades).map(normalizarActividad);
  const { trabajo, data } = await obtenerDatosPlan(usuarioId, body);
  if (!trabajo.carta_aceptacion_pdf || trabajo.estado_plan_labor_social !== 'aceptado') {
    throw crearError(400, 'Necesitas la solicitud aceptada y la carta de aceptación para presentar el plan.');
  }
  if (['pendiente', 'aceptado', 'rechazado'].includes(trabajo.conformidad_plan_social)) {
    throw crearError(409, 'El plan ya fue presentado. Revisa su estado antes de continuar.');
  }
  const autorizado = await exigirPlazo(trabajo, data.periodoEstimado);
  const errores = validarPlan(data, actividadesValidadas, undefined, autorizado);
  if (errores.length) throw crearError(400, errores.map(error => error.mensaje).join(' '));
  return { trabajo, data, anexoPdf, actividadesValidadas };
}

module.exports = { prepararPlan, obtenerDatosPlan, crearError };
