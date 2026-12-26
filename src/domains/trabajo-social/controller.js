const { verificarLectura } = require('../plan/services/permisosPlan');
const {
  getTrabajosSociales: getTrabajosSocialesService,
} = require('./services/getTrabajosSociales.service');

const {
  anularRegistro,
} = require('./services/anulaciones.service');

const {
  getTrabajoSocialByUsuario: getTrabajoSocialByUsuarioService,
} = require('./services/getTrabajoSocialByUsuario.service');

const {
  getTrabajoSocialById: getTrabajoSocialByIdService,
} = require('./services/getTrabajoSocialById.service');

const {
  deleteTrabajoSeleccionado: deleteTrabajoSeleccionadoService
} = require(
  './services/deleteTrabajoSeleccionado.service'
);

const {
  declinarTrabajoSocial: declinarTrabajoSocialService
} = require(
  './services/declinarTrabajoSocial.service'
);

const {
  updateTrabajoSocial: updateTrabajoSocialService
} = require(
  './services/updateTrabajoSocial.service'
);

const {
  createTrabajoSocial: createTrabajoSocialService, revisarGrupo
} = require(
  './services/createTrabajoSocial.service'
);

//OBTENER TRABAJOS SOCIALES
const getTrabajosSociales = async (req, res) => {
  try {
    const data =
      await getTrabajosSocialesService({
        usuarioDocente: req.userRole === 'docente supervisor' ? (req.user.id || req.user.id_usuario || null) : undefined,
      });

    return res.status(200).json(data);
  } catch (error) {
    console.error(
      'Error al obtener trabajos sociales:',
      error
    );

    return res.status(500).json({
      message:
        'Error al obtener trabajos sociales',
      error: error.message,
    });
  }
};

// ANULAR TRABAJO SOCIAL
const anularTrabajoSocial = async (req, res) => {
  try {
    const resultado = await anularRegistro({
      trabajoId: req.params.trabajoId, gestorId: req.user.id || req.user.id_usuario,
      motivo: req.body?.motivo, autorizacion: req.body?.autorizacion,
    });
    return res.json(resultado);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ message: error.message });
    console.error('Error al anular registro:', error);
    return res.status(500).json({ message: 'No se pudo anular el registro.' });
  }
};

//OBTENER TRABAJO SOCIAL POR USUARIO
const getTrabajoSocialByUsuario = async (
  req,
  res
) => {
  try {
    const data =
      await getTrabajoSocialByUsuarioService(
        req.params.usuario_id
      );

    if (data) await verificarLectura(data, req.user);
    return res.status(200).json(data);
  } catch (error) {
    if (error.status === 403) return res.status(403).json({ message: error.message });
    console.error(
      'Error al obtener estado del trabajo social:',
      error
    );

    return res.status(500).json({
      error: 'Error interno del servidor',
    });
  }
};

//OBTENER TRABAJO SOCIAL POR ID
const getTrabajoSocialById = async (
  req,
  res
) => {
  try {
    const data =
      await getTrabajoSocialByIdService(
        req.params.id
      );

    if (data) await verificarLectura(data, req.user);
    return res.status(200).json(data);
  } catch (error) {
    if (error.status === 403) return res.status(403).json({ message: error.message });
    if (error.status === 404) {
      return res.status(404).json({
        message: error.message,
      });
    }

    console.error(
      'Error al obtener trabajo social por ID:',
      error
    );

    return res.status(500).json({
      message: 'Error interno',
      error,
    });
  }
};

//ARCHIVAR SOLICITUD RECHAZADA
const deleteTrabajoSeleccionado = async (
  req,
  res
) => {
  try {
    const resultado =
      await deleteTrabajoSeleccionadoService(
        req.params.id, req.user?.id || req.user?.id_usuario
      );

    return res.status(200).json(
      resultado
    );
  } catch (error) {
    if ([404, 409].includes(error.status)) {
      return res.status(error.status).json({
        message: error.message
      });
    }

    console.error(
      'Error al archivar solicitud:',
      error
    );

    return res.status(500).json({
      message:
        'Error al archivar la solicitud'
    });
  }
};

//DECLINAR TRABAJO SOCIAL
const declinarTrabajoSocial = async (
  req,
  res
) => {
  try {
    const resultado =
      await declinarTrabajoSocialService({
        trabajoId:
          req.body.trabajo_id,
        observacion:
          req.body.observacion,
        nuevoEstado:
          req.body.nuevo_estado,
        rol: req.userRole,
        usuarioId:
          req.user?.id ||
          req.user?.id_usuario ||
          null
      });

    return res.status(200).json(
      resultado
    );
  } catch (error) {
    if (
      [400, 403, 404, 409].includes(error.status)
    ) {
      return res
        .status(error.status)
        .json({
          message: error.message
        });
    }

    console.error(
      '❌ Error al cambiar estado del trabajo social:',
      error
    );

    return res.status(500).json({
      message:
        'Error interno al cambiar estado del trabajo social',
      error:
        error.message
    });
  }
};

//ACTUALIZAR TRABAJO SOCIAL
const updateTrabajoSocial = async (
  req,
  res
) => {
  try {
    const resultado =
      await updateTrabajoSocialService({
        id:
          req.params.id,
        estadoPlanLaborSocial:
          req.body.estado_plan_labor_social,
        conformidadPlanSocial:
          req.body.conformidad_plan_social,
        observacion:
          req.body.observacion,
        usuarioId:
          req.user?.id || req.user?.id_usuario || null,
        rol: req.userRole
      });

    return res.status(200).json(
      resultado
    );
  } catch (error) {
    if (
      [400, 403, 404, 409].includes(error.status)
    ) {
      return res
        .status(error.status)
        .json({
          message: error.message
        });
    }

    console.error(
      'Error al actualizar el trabajo social:',
      error
    );

    return res.status(500).json({
      message:
        'Error interno al actualizar el trabajo social.',
      error
    });
  }
};

//CREAR TRABAJO SOCIAL
const procesarRegistro = (servicio, estado) => async (req, res) => {
  try {
    const resultado = await servicio({
        usuarioId: req.user.id,
        programaAcademicoId:
          req.body.programa_academico_id,
        docenteId:
          req.body.docente_id,
        laborSocialId:
          req.body.labor_social_id,
        facultadId:
          req.body.facultad_id,
        tipoServicioSocial:
          req.body.tipo_servicio_social,
        lineaAccionId:
          req.body.linea_accion_id,
        integrantes:
          req.body.integrantes
      });

    return res.status(estado).json(
      resultado
    );
  } catch (error) {
    if (error.status) {
      return res
        .status(error.status)
        .json({
          message: error.message,
          ...(servicio === revisarGrupo ? detallesRevision(error.extra) : error.extra)
        });
    }

    console.error(
      '❌ Error al guardar selección con rollback:',
      error
    );

    return res.status(500).json({
      message:
        'Error al guardar selección',
      error:
        error.message
    });
  }
};

// La vista previa no necesita DNI, correos ni identificadores de otros trabajos.
function detallesRevision(extra = {}) {
  const { duplicados, codigos_no_encontrados, codigos_sin_correo, detalles,
    min_integrantes, max_integrantes, integrantes_incompletos, correos_invalidos } = extra;
  return { duplicados, codigos_no_encontrados, codigos_sin_correo, detalles,
    min_integrantes, max_integrantes,
    integrantes_incompletos: integrantes_incompletos?.map(({ codigo }) => ({ codigo })),
    correos_invalidos: correos_invalidos?.map(({ codigo }) => ({ codigo })) };
}

module.exports = {
  getTrabajosSociales,
  anularTrabajoSocial,
  getTrabajoSocialByUsuario,
  getTrabajoSocialById,
  deleteTrabajoSeleccionado,
  declinarTrabajoSocial,
  updateTrabajoSocial,
  createTrabajoSocial: procesarRegistro(createTrabajoSocialService, 201),
  previsualizarGrupo: procesarRegistro(revisarGrupo, 200),
};