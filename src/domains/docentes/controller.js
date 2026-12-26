const {
    getDocentes: getDocentesService
} = require('./services/getDocentes.service');

const {
    getDocentesByPrograma: getDocentesByProgramaService
} = require('./services/getDocentesByPrograma.service');

const {
    getDocenteByUsuario: getDocenteByUsuarioService
} = require('./services/getDocenteByUsuario.service');

const {
    getDatosDocenteByUsuario: getDatosDocenteByUsuarioService
} = require('./services/getDatosDocenteByUsuario.service');

const {
    getPerfilDocente: getPerfilDocenteService
} = require('./services/getPerfilDocente.service');

const {
    updatePerfilDocente: updatePerfilDocenteService
} = require('./services/updatePerfilDocente.service');

const {
    updateDocente: updateDocenteService
} = require('./services/updateDocente.service');

const {
    resetDocente: resetDocenteService
} = require('./services/resetDocente.service');

const {
    updateCelularFirma: updateCelularFirmaService
} = require('./services/updateCelularFirma.service');

const {
    deleteDocente: deleteDocenteService
} = require('./services/deleteDocente.service');

const {
  getTrabajosSociales: getTrabajosSocialesService,
} = require(
  './services/getTrabajosSociales.service'
);
const {
  getAsesorias: getAsesoriasService,
} = require('./services/getAsesorias.service');

const {
  updateAsesor: updateAsesorService,
} = require('./services/updateAsesor.service');

//LISTAR DOCENTES
const getDocentes = async (req, res) => {
    try {
        const docentes = await getDocentesService(['gestor-udh', 'programa-academico'].includes(req.userRole));

        return res.status(200).json(docentes);
    } catch (error) {
        console.error('Error al obtener docentes:', error);

        return res.status(500).json({
            message: 'Error al obtener docentes',
            error: error.message
        });
    }
};

//LISTAR DOCENTES POR PROGRAMA ACADEMICO
const getDocentesByPrograma = async (req, res) => {
    const { programa_id } = req.params;

    try {
        const docentes = await getDocentesByProgramaService(programa_id);

        return res.status(200).json(docentes);
    } catch (error) {
        console.error('Error al obtener docentes del programa:', error);

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : 'Error al obtener docentes del programa',
            ...(error.statusCode ? {} : { error: error.message })
        });
    }
};

//OBTENER DOCENTES ASOCIADOS A UN USUARIO
const getDocenteByUsuario = async (req, res) => {
    const { usuario_id } = req.params;

    try {
        const docente = await getDocenteByUsuarioService(usuario_id);

        return res.status(200).json(docente);
    } catch (error) {
        console.error('Error al buscar docente:', error);

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : 'Error al obtener docente'
        });
    }
};

//CARGAR PERFIL COMPLETO DEL DOCENTE
const getDatosDocenteByUsuario = async (req, res) => {
    const { usuario_id } = req.params;

    try {
        const docente = await getDatosDocenteByUsuarioService(usuario_id);

        return res.status(200).json(docente);
    } catch (error) {
        console.error('Error al obtener datos del docente:', error);

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : 'Error al obtener datos del docente',
            ...(error.statusCode ? {} : { error: error.message })
        });
    }
};

//DATOS DEL DOCENTE PRIMERA VEZ
const getPerfilDocente = async (req, res) => {
    const idUsuario = req.user.id;

    try {
        const perfil = await getPerfilDocenteService(idUsuario);

        return res.status(200).json(perfil);
    } catch (error) {
        if (error.statusCode === 404) {
            console.warn(
                'Docente NO encontrado para id_usuario:',
                idUsuario
            );

            return res.status(404).json({
                message: error.message
            });
        }

        console.error('Error /perfil:', error);

        return res.status(500).json({
            message: 'Error interno',
            error: error.message
        });
    }
};

//ACTUALZAR DATOS DEL DOCENTE POR PRIMERA VEZ
const updatePerfilDocente = async (req, res) => {
    const {
        nombre_docente,
        celular,
        id_usuario,
        dni
    } = req.body;

    try {
        const result = await updatePerfilDocenteService({
            nombre_docente,
            celular,
            id_usuario,
            dni,
            archivoFirma: req.file
        });

        return res.status(200).json(result);
    } catch (error) {
        console.error('Error al actualizar docente:', error);

        if (error.statusCode) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        return res.status(500).json({
            message: 'Error en el servidor al actualizar docente'
        });
    }
};

//ACTUALIZAR DOCENTE DESDE GESTOR UDH
const updateDocente = async (req, res) => {
    const { id_docente } = req.params;

    const {
        nombre_docente,
        programa_academico_id,
        facultad_id,
        email
    } = req.body;

    try {
        const result = await updateDocenteService(
            id_docente,
            {
                nombre_docente,
                programa_academico_id,
                facultad_id,
                email
            }
        );

        return res.status(200).json(result);
    } catch (error) {
        console.error(
            'Error al actualizar docente y usuario:',
            error
        );

        if (error.statusCode) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        return res.status(500).json({
            message: 'Error al actualizar docente y usuario',
            error: error.message
        });
    }
};

//RESTABLECER DATOS DOCENTE
const resetDocente = async (req, res) => {
    const { id_docente } = req.params;

    const {
        nombre_docente,
        email,
        facultad,
        programa_academico_id
    } = req.body;

    try {
        const result = await resetDocenteService(
            id_docente,
            {
                nombre_docente,
                email,
                facultad,
                programa_academico_id
            }
        );

        return res.status(200).json(result);
    } catch (error) {
        console.error(
            'Error al reiniciar datos del docente y usuario:',
            error
        );

        if (error.statusCode) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        return res.status(500).json({
            message: 'Error al reiniciar datos del docente y usuario',
            error: error.message
        });
    }
};

//ACTUALIZAR CELULAR Y FIRMA DEL DOCENTE
const updateCelularFirma = async (req, res) => {
    const { id_usuario } = req.params;
    const { celular } = req.body;

    try {
        const result = await updateCelularFirmaService(
            id_usuario,
            {
                celular,
                archivoFirma: req.file
            }
        );

        return res.status(200).json(result);
    } catch (error) {
        console.error(
            'Error al actualizar celular/firma del docente:',
            error
        );

        if (error.statusCode) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        return res.status(500).json({
            message: 'Error al actualizar celular/firma del docente',
            error: error.message
        });
    }
};

//ELIMINAR DOCENTES
const deleteDocente = async (req, res) => {
    const { id_docente } = req.params;

    try {
        const result = await deleteDocenteService(id_docente);

        return res.status(200).json(result);
    } catch (error) {
        console.error('Error al eliminar docente:', error);

        if (error.statusCode) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        return res.status(500).json({
            message: 'Error al eliminar docente y usuario.',
            error: error.message
        });
    }
};

//OBTENER TRABAJOS SOCIALES DE UN DOCENTE
const getTrabajosSociales = async (
  req,
  res
) => {
  try {
    const trabajosSociales =
      await getTrabajosSocialesService({
        docenteId: req.params.docenteId,
        incluirEvidencias: req.userRole === 'docente supervisor' && Boolean(req.user.id) && req.query.evidencias === '1',
        usuarioDocente: req.userRole === 'docente supervisor' ? req.user.id : undefined,
        estado: req.query.estado,
      });

    return res
      .status(200)
      .json(trabajosSociales);
  } catch (error) {
    console.error(
      'Error al obtener trabajos sociales de docente:',
      error
    );

    return res.status(500).json({
      message:
        'Error al obtener trabajos sociales de docente',
      error,
    });
  }
};

//OBTENER ASESORIAS DE UN DOCENTE
const getAsesorias = async (req, res) => {
  try {
    const resultado =
      await getAsesoriasService();

    return res.status(200).json(resultado);
  } catch (error) {
    console.error(
      'Error al obtener trabajos sociales con detalle:',
      error
    );

    return res.status(500).json({
      message:
        'Error interno al obtener trabajos sociales con detalle',
      error: error.message,
    });
  }
};

//ACTUALIZAR ASESOR DE UN TRABAJO SOCIAL
const updateAsesor = async (req, res) => {
  try {
    const resultado =
      await updateAsesorService({
        trabajoId: req.params.trabajoId,
        nuevoDocenteId: req.body?.nuevo_docente_id,
        anteriorId: req.body?.docente_actual_id,
        gestorId: req.user.id || req.user.id_usuario,
        motivo: req.body?.motivo,
        autorizacion: req.body?.autorizacion,
      });

    return res.status(200).json(resultado);
  } catch (error) {
    console.error(
      'Error al actualizar el asesor:',
      error
    );

    return res
      .status(error.status || 500)
      .json({
        message:
          error.status
            ? error.message
            : 'Error interno al actualizar el asesor.',
        ...(error.status
          ? {}
          : { error: error.message }),
      });
  }
};
module.exports = {
    getDocentes,
    getDocentesByPrograma,
    getDocenteByUsuario,
    getDatosDocenteByUsuario,
    getPerfilDocente,
    updatePerfilDocente,
    updateDocente,
    resetDocente,
    updateCelularFirma,
    deleteDocente,
    getTrabajosSociales,
    getAsesorias,
    updateAsesor,
};