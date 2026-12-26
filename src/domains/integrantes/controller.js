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
                req.params.trabajo_social_id,
                req.userRole === 'docente supervisor' && req.query.resumen === '1' ? req.user.id : undefined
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

function datosRetiro(req) {
    return {
        gestorId: req.user.id || req.user.id_usuario,
        motivo: req.body?.motivo,
        autorizacion: req.body?.autorizacion,
    };
}

const cambiarModalidad = async (req, res) => {
    const { tipo_servicio_social: tipo, codigo, integrante_id: integranteId } = req.body || {};
    const trabajoSocialId = req.params.trabajoId;
    if (!['individual', 'grupal'].includes(tipo) || !/^[1-9]\d*$/.test(trabajoSocialId)) {
        return res.status(400).json({ message: 'Trabajo o modalidad inválidos.' });
    }
    try {
        let resultado;
        if (tipo === 'grupal') {
            resultado = await agregarIntegrantePorCodigoService({
                trabajoSocialId, codigo, codigos: req.body.codigos, convertirGrupal: true
            });
        } else {
            if (!Number.isSafeInteger(integranteId) || integranteId <= 0) {
                return res.status(400).json({ message: 'Confirma el integrante que se retirará.' });
            }
            resultado = await deleteIntegranteService(trabajoSocialId, integranteId, {
                ...datosRetiro(req), convertirIndividual: true
            });
        }
        return res.json({ ...resultado, tipo_servicio_social: tipo });
    } catch (error) {
        const status = error.statusCode || error.status;
        if ([400, 404, 409, 422].includes(status)) {
            return res.status(status).json({ message: error.message });
        }
        console.error('Error al cambiar modalidad:', error);
        return res.status(500).json({ message: 'No se pudo cambiar la modalidad.' });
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
                req.params.integranteId, datosRetiro(req)
            );

        return res.status(200).json(
            resultado
        );
    } catch (error) {
        const status = error.statusCode || error.status;
        if ([400, 404, 409].includes(status)) {
            return res
                .status(status)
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
                'No se pudo registrar el retiro. Verifica la configuración del historial.'
        });
    }
};

const { miGrupo } = require('./services/miGrupo.service');

async function consultarMiGrupo(req, res) {
    try {
        const grupo = await miGrupo(req.user.id);
        const usuario = grupo && await require('../../../models/Usuario').findByPk(req.user.id, {
            attributes: ['primera_vez', 'whatsapp']
        });
        const perfilPendiente = Boolean(grupo && (usuario?.primera_vez || !usuario?.whatsapp));
        return res.set('Cache-Control', 'no-store').json({ grupo, perfilPendiente });
    } catch (error) {
        console.error('Error al consultar el grupo del estudiante', error);
        return res.status(500).json({ message: 'No se pudo consultar tu grupo.' });
    }
}

module.exports = {
    consultarMiGrupo,
    cambiarModalidad,
    getIntegrantesByTrabajo,
    getIntegrantesEstudianteActual,
    agregarIntegrantePorCodigo,
    deleteIntegrante
};
