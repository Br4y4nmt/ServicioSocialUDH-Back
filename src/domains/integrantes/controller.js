const {
    getIntegrantesByTrabajo: getIntegrantesByTrabajoService
} = require(
    './services/getIntegrantesByTrabajo.service'
);

const {
    getIntegrantesEstudianteActual: getIntegrantesEstudianteActualService
} = require(
    './services/getIntegrantesEstudianteActual.service'
);

const {
    agregarIntegrantePorCodigo: agregarIntegrantePorCodigoService
} = require(
    './services/agregarIntegrantePorCodigo.service'
);

const {
    deleteIntegrante: deleteIntegranteService
} = require(
    './services/deleteIntegrante.service'
);

//OBTENER INTEGRANTES POR TRABAJO SOCIAL
const getIntegrantesByTrabajo = async (
    req,
    res
) => {
    try {
        const integrantes =
            await getIntegrantesByTrabajoService(
                req.params.trabajo_social_id
            );

        return res.status(200).json(
            integrantes
        );
    } catch (error) {
        console.error(
            'Error al obtener integrantes:',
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
            message: 'Error del servidor'
        });
    }
};

//OBTENER INTEGRANTES DEL ESTUDIANTE ACTUAL
const getIntegrantesEstudianteActual = async (
    req,
    res
) => {
    try {
        const resultado =
            await getIntegrantesEstudianteActualService(
                req.query.usuario_id
            );

        return res.status(200).json(
            resultado
        );
    } catch (error) {
        console.error(
            'Error al obtener integrantes del estudiante:',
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
            message: 'Error del servidor'
        });
    }
};

//AGREGAR INTEGRANTE POR CÓDIGO
const agregarIntegrantePorCodigo = async (
    req,
    res
) => {
    try {
        const resultado =
            await agregarIntegrantePorCodigoService({
                trabajoSocialId:
                    req.body.trabajo_social_id,
                codigo:
                    req.body.codigo
            });

        return res.status(201).json(
            resultado
        );
    } catch (error) {
        console.error(
            'Error al agregar integrante por código:',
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
                'Error interno al agregar integrante',
            error:
                error.message
        });
    }
};

//ELIMINAR INTEGRANTE
const deleteIntegrante = async (
    req,
    res
) => {
    try {
        const resultado =
            await deleteIntegranteService(
                req.params.trabajoId,
                req.params.integranteId
            );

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
            'Error al eliminar integrante del grupo:',
            error
        );

        return res.status(500).json({
            message:
                'Error interno al eliminar integrante del grupo',
            error:
                error.message
        });
    }
};

module.exports = {
    getIntegrantesByTrabajo,
    getIntegrantesEstudianteActual,
    agregarIntegrantePorCodigo,
    deleteIntegrante
};