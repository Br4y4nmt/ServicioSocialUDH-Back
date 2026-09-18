const TrabajoSocialSeleccionado = require('../../../../models/TrabajoSocialSeleccionado');
const SystemConfig = require('../../../../models/SystemConfig');
const Estudiantes = require('../../../../models/Estudiantes');
const Facultades = require('../../../../models/Facultades');
const ProgramasAcademicos = require('../../../../models/ProgramasAcademicos');
const LaboresSociales = require('../../../../models/LaboresSociales');
const LineaDeAccion = require('../../../../models/LineaDeAccion');

const {
  generarPlanServicioSocialPdf,
} = require('./planPdf.service');

const crearError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const limpiarTexto = (value) => {
  return String(value ?? '').trim();
};

const parseFecha = (value) => {
  const partes = limpiarTexto(value).split('-').map(Number);

  if (
    partes.length !== 3 ||
    partes.some((parte) => Number.isNaN(parte))
  ) {
    return null;
  }

  const [anio, mes, dia] = partes;
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));

  if (
    fecha.getUTCFullYear() !== anio ||
    fecha.getUTCMonth() !== mes - 1 ||
    fecha.getUTCDate() !== dia
  ) {
    return null;
  }

  return fecha;
};

const obtenerHoy = () => {
  const ahora = new Date();

  return new Date(
    Date.UTC(
      ahora.getFullYear(),
      ahora.getMonth(),
      ahora.getDate()
    )
  );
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

const validarCamposPlan = (data) => {
  const campos = [
    'nombreInstitucion',
    'nombreResponsable',
    'fechaPresentacion',
    'periodoEstimado',
    'introduccion',
    'justificacion',
    'objetivoGeneral',
    'objetivosEspecificos',
    'nombreEntidad',
    'misionVision',
    'areasIntervencion',
    'ubicacionPoblacion',
    'areaInfluencia',
    'metodologiaIntervencion',
    'recursosRequeridos',
    'resultadosEsperados',
  ];

  const faltantes = campos.filter(
    (campo) => !limpiarTexto(data[campo])
  );

  if (faltantes.length > 0) {
    throw crearError(
      400,
      `Completa todos los campos requeridos del plan: ${faltantes.join(', ')}`
    );
  }
};

const validarActividades = (
  actividades,
  periodoEstimado
) => {
  if (
    !Array.isArray(actividades) ||
    actividades.length === 0
  ) {
    throw crearError(
      400,
      'Debes agregar al menos una actividad al cronograma'
    );
  }

  const hoy = obtenerHoy();

  const normalizadas = actividades.map(
    (actividad, index) => {
      const item = {
        actividad: limpiarTexto(
          actividad?.actividad
        ),
        justificacion: limpiarTexto(
          actividad?.justificacion
        ),
        fecha: limpiarTexto(
          actividad?.fecha
        ),
        fechaFin: limpiarTexto(
          actividad?.fechaFin ??
          actividad?.fecha_fin_primero ??
          actividad?.fecha_fin
        ),
        resultados: limpiarTexto(
          actividad?.resultados
        ),
      };

      if (
        !item.actividad ||
        !item.justificacion ||
        !item.fecha ||
        !item.fechaFin ||
        !item.resultados
      ) {
        throw crearError(
          400,
          `La actividad ${index + 1} tiene datos incompletos`
        );
      }

      const fechaInicio = parseFecha(
        item.fecha
      );

      const fechaFin = parseFecha(
        item.fechaFin
      );

      if (!fechaInicio || !fechaFin) {
        throw crearError(
          400,
          `La actividad ${index + 1} contiene fechas inválidas`
        );
      }

      if (
        fechaInicio < hoy ||
        fechaFin < hoy
      ) {
        throw crearError(
          400,
          `La actividad ${index + 1} contiene fechas anteriores a hoy`
        );
      }

      if (fechaFin < fechaInicio) {
        throw crearError(
          400,
          `La fecha fin de la actividad ${index + 1} no puede ser anterior a la fecha de inicio`
        );
      }

      return item;
    }
  );

  const periodos = {
    '4 MESES': 120,
    '5 MESES': 150,
    '6 MESES': 180,
  };

  const periodo = limpiarTexto(
    periodoEstimado
  ).toUpperCase();

  const diasRequeridos =
    periodos[periodo];

  if (!diasRequeridos) {
    throw crearError(
      400,
      'El periodo estimado seleccionado no es válido'
    );
  }

  const milisegundosDia =
    1000 * 60 * 60 * 24;

  const totalDias = normalizadas.reduce(
    (total, actividad) => {
      const fechaInicio = parseFecha(
        actividad.fecha
      );

      const fechaFin = parseFecha(
        actividad.fechaFin
      );

      const diferencia =
        (fechaFin - fechaInicio) /
        milisegundosDia;

      return total + Math.max(
        diferencia,
        0
      );
    },
    0
  );

  if (totalDias < diasRequeridos) {
    throw crearError(
      400,
      `La suma total de las actividades es de ${Math.floor(totalDias)} días, pero el periodo estimado requiere ${diasRequeridos} días`
    );
  }

  const ordenadas = [
    ...normalizadas,
  ].sort(
    (a, b) =>
      parseFecha(a.fecha) -
      parseFecha(b.fecha)
  );

  for (
    let i = 1;
    i < ordenadas.length;
    i++
  ) {
    const anteriorFin = parseFecha(
      ordenadas[i - 1].fechaFin
    );

    const actualInicio = parseFecha(
      ordenadas[i].fecha
    );

    if (actualInicio < anteriorFin) {
      throw crearError(
        400,
        `La actividad "${ordenadas[i].actividad}" comienza antes de que termine la actividad anterior`
      );
    }
  }

  return normalizadas;
};

const obtenerDatosPlan = async (
  usuarioId,
  body
) => {
  const trabajo =
    await TrabajoSocialSeleccionado.findOne({
      where: {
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
      nombreInstitucion: limpiarTexto(
        body.nombreInstitucion
      ),
      nombreResponsable: limpiarTexto(
        body.nombreResponsable
      ),
      fechaPresentacion: limpiarTexto(
        body.fechaPresentacion
      ),
      periodoEstimado: limpiarTexto(
        body.periodoEstimado
      ),
      introduccion: limpiarTexto(
        body.introduccion
      ),
      justificacion: limpiarTexto(
        body.justificacion
      ),
      objetivoGeneral: limpiarTexto(
        body.objetivoGeneral
      ),
      objetivosEspecificos: limpiarTexto(
        body.objetivosEspecificos
      ),
      nombreEntidad: limpiarTexto(
        body.nombreEntidad
      ),
      misionVision: limpiarTexto(
        body.misionVision
      ),
      areasIntervencion: limpiarTexto(
        body.areasIntervencion
      ),
      ubicacionPoblacion: limpiarTexto(
        body.ubicacionPoblacion
      ),
      areaInfluencia: limpiarTexto(
        body.areaInfluencia
      ),
      metodologiaIntervencion: limpiarTexto(
        body.metodologiaIntervencion
      ),
      recursosRequeridos: limpiarTexto(
        body.recursosRequeridos
      ),
      resultadosEsperados: limpiarTexto(
        body.resultadosEsperados
      ),
    },
  };
};

const previsualizarPlan = async ({
  usuarioId,
  body,
  file,
}) => {
  const config = await SystemConfig.findByPk(1);

  if (!config) {
    throw crearError(
      500,
      'Configuración del sistema no encontrada'
    );
  }

  if (
    Number(
      config.subida_plan_servicio_social_habilitada
    ) !== 1
  ) {
    throw crearError(
      403,
      'La subida del plan social está deshabilitada actualmente'
    );
  }

  const anexoPdf = validarAnexoPdf(
    file
  );

  const actividades = obtenerActividades(
    body.actividades
  );

  const { data } = await obtenerDatosPlan(
    usuarioId,
    body
  );

  validarCamposPlan(data);

  const actividadesValidadas =
    validarActividades(
      actividades,
      data.periodoEstimado
    );

  const pdf =
    await generarPlanServicioSocialPdf(
      {
        ...data,
        actividades:
          actividadesValidadas,
      },
      [anexoPdf]
    );

  return pdf;
};

module.exports = {
  previsualizarPlan,
};