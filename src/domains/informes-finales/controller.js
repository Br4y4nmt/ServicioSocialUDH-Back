const {
  actualizarEstadoInforme: actualizarEstadoInformeService,
} = require(
  './services/actualizarEstadoInforme.service'
);

const {
  getInformesFinalesDocente: getInformesFinalesDocenteService,
} = require(
  './services/getInformesFinalesDocente.service'
);

const {
  getInformesFinalesAprobados: getInformesFinalesAprobadosService,
} = require(
  './services/getInformesFinalesAprobados.service'
);

const {
  getMotivoRechazoInforme: getMotivoRechazoInformeService,
} = require(
  './services/getMotivoRechazoInforme.service'
);

const {
  guardarInformeFinal: guardarInformeFinalService,
} = require(
  './services/guardarInformeFinal.service'
);

// ACTUALIZAR ESTADO DE INFORME FINAL
const actualizarEstadoInforme = async (
  req,
  res
) => {
  try {
    const resultado =
      await actualizarEstadoInformeService({
        trabajoId: req.params.id,
        archivoRevisado: req.body.archivo_revisado,
        rol: req.userRole,
        nuevoEstado: req.body.nuevo_estado,
        observacion: req.body.observacion,
        usuarioId:
          req.user?.id ||
          req.user?.id_usuario ||
          null,
      });

    return res.status(200).json(resultado);
  } catch (error) {
    console.error(
      'Error actualizando estado:',
      error
    );

    return res.status(error.status || 500).json({
      message:
        error.status ? error.message : 'No se pudo confirmar la revisión. Actualiza la lista antes de reintentar.',
    });
  }
};

// OBTENER INFORMES FINALES DEL DOCENTE
const getInformesFinalesDocente = async (
  req,
  res
) => {
  try {
    const informes =
      await getInformesFinalesDocenteService(
        req.user.id
      );

    return res.status(200).json(informes);
  } catch (error) {
    console.error(
      'Error al obtener informes finales:',
      error
    );

    return res.status(error.status || 500).json({
      message:
        error.message ||
        'Error interno al obtener informes finales',
    });
  }
};

// OBTENER INFORMES FINALES APROBADOS
const getInformesFinalesAprobados = async (
  req,
  res
) => {
  try {
    const informes =
      await getInformesFinalesAprobadosService();

    return res.status(200).json(informes);
  } catch (error) {
    console.error(
      'Error al obtener informes finales aprobados:',
      error
    );

    return res.status(500).json({
      message:
        'Error interno al obtener informes finales aprobados',
    });
  }
};

// GUARDAR INFORME FINAL
const guardarInformeFinal = async (
  req,
  res
) => {
  try {
    const resultado =
      await guardarInformeFinalService({
        trabajoId: req.body.trabajo_id,
        usuarioId: req.user.id || req.user.id_usuario,
        anterior: req.body.archivo_anterior,
        archivo: req.file,
      });

    return res.status(200).json(resultado);
  } catch (error) {
    console.error(
      'Error al guardar el informe final:',
      error
    );

    return res.status(error.status || 500).json({
      message:
        error.status ? error.message : 'No se pudo confirmar el envío. Actualiza la página antes de reintentar.',
    });
  }
};

// OBTENER MOTIVO DE RECHAZO DEL INFORME FINAL
const getMotivoRechazoInforme = async (
  req,
  res
) => {
  try {
    const resultado =
      await getMotivoRechazoInformeService(
        req.params.trabajoId
      );

    return res.status(200).json(resultado);
  } catch (error) {
    console.error(
      'Error al obtener motivo de rechazo del informe:',
      error
    );

    return res
      .status(error.status || 500)
      .json({
        message:
          error.message ||
          'Error interno al obtener el motivo de rechazo.',
        ...(error.status
          ? {}
          : { error: error.message }),
      });
  }
};

module.exports = {
  actualizarEstadoInforme,
  getInformesFinalesDocente,
  getInformesFinalesAprobados,
  guardarInformeFinal,
  getMotivoRechazoInforme,
};