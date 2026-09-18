const {
    uploadEvidencia: uploadEvidenciaService
} = require('./services/uploadEvidencia.service');

const {
    eliminarEvidencia
} = require('./utils/evidencia.util');

const {
    getCronogramaByTrabajo: getCronogramaByTrabajoService
} = require(
    './services/getCronogramaByTrabajo.service'
);

const {
    updateEstadoActividad: updateEstadoActividadService
} = require(
    './services/updateEstadoActividad.service'
);

const {
    updateObservacion: updateObservacionService
} = require(
    './services/updateObservacion.service'
);

const {
    habilitarCorreccion: habilitarCorreccionService
} = require(
    './services/habilitarCorreccion.service'
);

const {
    getCronogramaByUsuario: getCronogramaByUsuarioService
} = require(
    './services/getCronogramaByUsuario.service'
);

const {
    getProcesoCronograma: getProcesoCronogramaService
} = require(
    './services/getProcesoCronograma.service'
);

const {
  getFechasFinPrimero: getFechasFinPrimeroService,
} = require(
  './services/getFechasFinPrimero.service'
);

const {
  actualizarFecha: actualizarFechaService,
} = require(
  './services/actualizarFecha.service'
);

const {
  getVencidosSinEvidencia: getVencidosSinEvidenciaService,
} = require('./services/getVencidosSinEvidencia.service');

//SUBIR EVIDENCIA AL CRONOGRAMA
const uploadEvidencia = async (req, res) => {
    try {
        const resultado =
            await uploadEvidenciaService({
                actividadId:
                    req.params.actividad_id,
                estado:
                    req.body.estado,
                archivo:
                    req.file
            });

        return res.status(200).json(
            resultado
        );
    } catch (error) {
        if (
            req.file &&
            req.file.filename
        ) {
            await eliminarEvidencia(
                req.file.filename
            );
        }

        console.error(
            'Error al subir evidencia:',
            error
        );

        if (error.statusCode) {
            const respuesta = {
                message: error.message
            };

            if (error.detalles) {
                respuesta.detalles =
                    error.detalles;
            }

            return res
                .status(error.statusCode)
                .json(respuesta);
        }

        return res.status(500).json({
            message:
                'Error al subir evidencia'
        });
    }
};

//CRONOGRAMA DE ACTIVIDADES DE UN SERVICIO SOCIAL
const getCronogramaByTrabajo = async (
    req,
    res
) => {
    try {
        const actividades =
            await getCronogramaByTrabajoService(
                req.params.trabajo_social_id
            );

        return res.status(200).json(
            actividades
        );
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message:
                'Error al obtener el cronograma por trabajo_social_id'
        });
    }
};

//ACTUALIZAR ESTADO DE LA ACTIVIDAD
const updateEstadoActividad = async (
    req,
    res
) => {
    try {
        const resultado =
            await updateEstadoActividadService(
                req.params.id,
                req.body.estado
            );

        return res.status(200).json(
            resultado
        );
    } catch (error) {
        console.error(
            'Error al actualizar estado de la actividad:',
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
                'Error al actualizar estado'
        });
    }
};

//ACTUALIZAR OBSERVACIÒN
const updateObservacion = async (
    req,
    res
) => {
    try {
        const resultado =
            await updateObservacionService(
                req.params.id,
                req.body.observacion
            );

        return res.status(200).json(
            resultado
        );
    } catch (error) {
        console.error(
            'Error al guardar observación:',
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
                'Error al guardar observación'
        });
    }
};

// HABILITAR CORRECCION
const habilitarCorreccion = async (
    req,
    res
) => {
    try {
        const resultado =
            await habilitarCorreccionService(
                req.params.id
            );

        return res.status(200).json(
            resultado
        );
    } catch (error) {
        console.error(
            'Error habilitando corrección:',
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
                'Error al habilitar la corrección'
        });
    }
};

//OBTENER EL CRONOGRAMA DE UN USUARIO
const getCronogramaByUsuario = async (
    req,
    res
) => {
    try {
        const actividades =
            await getCronogramaByUsuarioService(
                req.params.usuario_id
            );

        return res.status(200).json(
            actividades
        );
    } catch (error) {
        console.error(error);

        if (error.statusCode) {
            return res
                .status(error.statusCode)
                .json({
                    message: error.message
                });
        }

        return res.status(500).json({
            error:
                'Error al obtener cronograma'
        });
    }
};

//CRONOGRAMA
const getProcesoCronograma = async (
    req,
    res
) => {
    try {
        const resultado =
            await getProcesoCronogramaService(
                req.params.trabajo_social_id
            );

        return res.status(200).json(
            resultado
        );
    } catch (error) {
        console.error(
            'Error al obtener proceso del cronograma:',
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
                'Error interno al obtener el proceso del cronograma',
            error:
                error.message
        });
    }
};

//OBTENER FECHAS FIN PRIMERO
const getFechasFinPrimero = async (
  req,
  res
) => {
  try {
    const resultado =
      await getFechasFinPrimeroService({
        usuarioId: req.params.usuarioId,
      });

    return res.status(200).json(resultado);
  } catch (error) {
    console.error(
      '❌ Error al obtener fechas_fin_primero:',
      error
    );

    return res
      .status(error.status || 500)
      .json({
        message:
          error.status
            ? error.message
            : 'Error interno al obtener fechas_fin_primero',
        ...(error.status
          ? {}
          : { error: error.message }),
      });
  }
};

//ACTUALIZAR FECHA FIN PRIMERO
const actualizarFecha = async (
  req,
  res
) => {
  try {
    const resultado =
      await actualizarFechaService({
        id: req.params.id,
        fechaFinPrimero:
          req.body.fecha_fin_primero,
        resultados: req.body.resultados,
      });

    return res.status(200).json(resultado);
  } catch (error) {
    console.error(
      'Error al actualizar la fecha:',
      error
    );

    return res
      .status(error.status || 500)
      .json({
        message:
          error.status
            ? error.message
            : 'Error interno al actualizar la fecha',
        ...(error.status
          ? {}
          : { error: error.message }),
      });
  }
};

//OBTENER TRABAJOS SOCIALES CON ACTIVIDADES VENCIDAS SIN EVIDENCIA
const getVencidosSinEvidencia = async (req, res) => {
  try {
    const resultado =
      await getVencidosSinEvidenciaService();

    return res
      .status(200)
      .json(resultado);
  } catch (error) {
    console.error(
      'Error al obtener trabajos sociales con actividades vencidas:',
      error
    );

    return res.status(500).json({
      message:
        'Error al obtener trabajos sociales con actividades vencidas sin evidencia',
      error: error.message,
    });
  }
};

module.exports = {
    uploadEvidencia,
    getCronogramaByTrabajo,
    updateEstadoActividad,
    updateObservacion,
    habilitarCorreccion,
    getCronogramaByUsuario,
    getProcesoCronograma,
    getFechasFinPrimero,
    actualizarFecha,
    getVencidosSinEvidencia,
};