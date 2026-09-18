const {
  getTrabajosSociales: getTrabajosSocialesService,
} = require('./services/getTrabajosSociales.service');

const {
  deleteTrabajoSocial: deleteTrabajoSocialService,
} = require('./services/deleteTrabajoSocial.service');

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
  createTrabajoSocial: createTrabajoSocialService
} = require(
  './services/createTrabajoSocial.service'
);

//OBTENER TRABAJOS SOCIALES
const getTrabajosSociales = async (req, res) => {
  try {
    const data =
      await getTrabajosSocialesService();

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

//ELIMINAR TRABAJO SOCIAL
const deleteTrabajoSocial = async (req, res) => {
  try {
    const data =
      await deleteTrabajoSocialService(
        req.params.trabajoId
      );

    return res.status(200).json(data);
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({
        message: error.message,
      });
    }

    console.error(
      'Error al eliminar trabajo social:',
      error
    );

    return res.status(500).json({
      message:
        'Error interno al eliminar el trabajo social',
      error: error.message,
    });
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

    return res.status(200).json(data);
  } catch (error) {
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

    return res.status(200).json(data);
  } catch (error) {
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

//ELIMINAR TRABAJO SOCIAL SELECCIONADO
const deleteTrabajoSeleccionado = async (
  req,
  res
) => {
  try {
    const resultado =
      await deleteTrabajoSeleccionadoService(
        req.params.id
      );

    return res.status(200).json(
      resultado
    );
  } catch (error) {
    if (error.status === 404) {
      return res.status(404).json({
        message: error.message
      });
    }

    console.error(
      'Error al eliminar elección:',
      error
    );

    return res.status(500).json({
      message:
        'Error al eliminar la elección'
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
      error.status === 400 ||
      error.status === 404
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
          req.user?.id || null
      });

    return res.status(200).json(
      resultado
    );
  } catch (error) {
    if (
      error.status === 400 ||
      error.status === 404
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
const createTrabajoSocial = async (
  req,
  res
) => {
  try {
    const resultado =
      await createTrabajoSocialService({
        usuarioId:
          req.body.usuario_id,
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

    return res.status(201).json(
      resultado
    );
  } catch (error) {
    if (error.status) {
      return res
        .status(error.status)
        .json({
          message: error.message,
          ...error.extra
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

module.exports = {
  getTrabajosSociales,
  deleteTrabajoSocial,
  getTrabajoSocialByUsuario,
  getTrabajoSocialById,
  deleteTrabajoSeleccionado,
  declinarTrabajoSocial,
  updateTrabajoSocial,
  createTrabajoSocial,
};