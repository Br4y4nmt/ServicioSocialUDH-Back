const {
    getEstudianteByUsuario: getEstudianteByUsuarioService
} = require(
    './services/getEstudianteByUsuario.service'
);

const {
    updateDatosEstudiante: updateDatosEstudianteService
} = require(
    './services/updateDatosEstudiante.service'
);

const {
    getEstudiantes: getEstudiantesService
} = require(
    './services/getEstudiantes.service'
);

const {
  getEstudiantesFinalizados: getEstudiantesFinalizadosService,
} = require(
  './services/getEstudiantesFinalizados.service'
);

const {
    updateEstadoEstudiante: updateEstadoEstudianteService
} = require(
    './services/updateEstadoEstudiante.service'
);

const {
  getSeguimiento: getSeguimientoService,
} = require(
  './services/getSeguimiento.service'
);

//OBTENER DATOS DEL ESTUDIANTE
const getEstudianteByUsuario = async (
    req,
    res
) => {
    try {
        const estudiante =
            await getEstudianteByUsuarioService(
                req.params.usuario_id
            );

        return res.status(200).json(
            estudiante
        );
    } catch (error) {
        console.error(
            'Error al obtener estudiante:',
            error
        );

        if (error.statusCode) {
            return res
                .status(error.statusCode)
                .json({
                    message: error.message
                });
        }

        return res.status(500).json({
            error: 'Error del servidor'
        });
    }
};

//ACTUALIZAR DATOS ESTUDIANTE
const updateDatosEstudiante = async (
    req,
    res
) => {
    if (req.userRole === 'alumno' && Number(req.params.usuario_id) !== Number(req.user.id)) {
        return res.status(403).json({ message: 'Solo puedes completar tu propio perfil.' });
    }
    try {
        const resultado =
            await updateDatosEstudianteService({
                  esAlumno: req.userRole === 'alumno',
                usuarioId:
                    req.params.usuario_id,
                celular:
                    req.body.celular,
                sede:
                    req.body.sede,
                modalidad:
                    req.body.modalidad
            });

        return res.status(200).json(
            resultado
        );
    } catch (error) {
        console.error(
            'Error al actualizar datos:',
            error
        );

        if (error.statusCode) {
            return res
                .status(error.statusCode)
                .json({
                    message: error.message
                });
        }

        return res.status(500).json({
            message:
                'Error al actualizar datos',
            error
        });
    }
};

//LISTAR ESTUDIANTES
const getEstudiantes = async (
    req,
    res
) => {
    try {
        const estudiantes =
            await getEstudiantesService();

        return res.status(200).json(
            estudiantes
        );
    } catch (error) {
        console.error(
            'Error al obtener estudiantes:',
            error.message
        );

        console.error(error);

        return res.status(500).json({
            message:
                'Error al obtener estudiantes',
            error
        });
    }
};

//CAMBIAR ESTADO DEL ESTUDIANTE
const updateEstadoEstudiante = async (
    req,
    res
) => {
    try {
        const resultado =
            await updateEstadoEstudianteService({
                idEstudiante:
                    req.body.id_estudiante,
                idIntegrante:
                    req.body.id_integrante,
                estado:
                    req.body.estado
            });

        return res.status(200).json(
            resultado
        );
    } catch (error) {
        console.error(
            'Error al cambiar estado:',
            error
        );

        if (error.statusCode) {
            return res
                .status(error.statusCode)
                .json({
                    message: error.message
                });
        }

        return res.status(500).json({
            message:
                'Error interno al cambiar estado',
            error:
                error.message
        });
    }
};

//OBTENER ESTUDIANTES FINALIZADOS
const getEstudiantesFinalizados = async (
  req,
  res
) => {
  try {
    const resultado =
      await getEstudiantesFinalizadosService({ incluirCelular: req.userRole === 'gestor-udh' });

    return res.status(200).json(resultado);
  } catch (error) {
    console.error(
      'Error en /estudiantes-finalizados:',
      error
    );

    return res.status(500).json({
      message:
        'Error al obtener estudiantes finalizados',
      error: error.message,
    });
  }
};

const getSeguimiento = async (req, res) => {
  try {
    const resultado =
      await getSeguimientoService({
        idEstudiante: req.params.idEstudiante,
      });

    return res.status(200).json(resultado);
  } catch (error) {
    console.error(
      '❌ Error en seguimiento:',
      error
    );

    return res
      .status(error.status || 500)
      .json({
        message:
          error.status
            ? error.message
            : 'Error al obtener seguimiento del trámite',
        ...(error.status
          ? {}
          : { error: error.message }),
      });
  }
};

module.exports = {
    getEstudianteByUsuario,
    updateDatosEstudiante,
    getEstudiantes,
    updateEstadoEstudiante,
    getEstudiantesFinalizados,
    getSeguimiento,
};