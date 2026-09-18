const {
    getCartasGrupo: getCartasGrupoService
} = require(
    './services/getCartasGrupo.service'
);

const {
    aceptarDesignacion: aceptarDesignacionService
} = require(
    './services/aceptarDesignacion.service'
);

const {
    obtenerDocumentoCartaAceptacion: obtenerDocumentoCartaAceptacionService
} = require(
    './services/obtenerDocumentoCartaAceptacion.service'
);

const {
    obtenerBaseUrl
} = require(
    './utils/cartaAceptacion.utils'
);

// OBTENER CARTAS DE ACEPTACIÓN DEL GRUPO
const getCartasGrupo = async (
    req,
    res
) => {
    try {
        const resultado =
            await getCartasGrupoService(
                req.params.trabajo_id
            );

        return res.status(200).json(
            resultado
        );
    } catch (error) {
        console.error(
            'Error al obtener cartas del grupo:',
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
                'Error al obtener cartas de aceptación del grupo'
        });
    }
};

// ACEPTAR DESIGNACIÓN Y GENERAR CARTA DE ACEPTACIÓN
const aceptarDesignacion = async (
    req,
    res
) => {
    try {
        const resultado =
            await aceptarDesignacionService({
                trabajoId:
                    req.params.id,
                usuarioId:
                    req.user?.id ||
                    req.user?.id_usuario,
                baseUrl:
                    obtenerBaseUrl(req)
            });

        return res.status(200).json(
            resultado
        );
    } catch (error) {
        console.error(
            'Error al aceptar trabajo social:',
            error
        );

        if (
            error.statusCode ||
            error.status
        ) {
            return res
                .status(
                    error.statusCode ||
                    error.status
                )
                .json({
                    message:
                        error.message
                });
        }

        return res.status(500).json({
            message:
                error.message ||
                'Error al aceptar el trabajo social'
        });
    }
};

// OBTENER DOCUMENTO PDF DE LA CARTA DE ACEPTACIÓN
const obtenerDocumentoCartaAceptacion = async (
    req,
    res
) => {
    try {
        const rutaPDF =
            await obtenerDocumentoCartaAceptacionService(
                req.params.id
            );

        res.setHeader(
            'Content-Type',
            'application/pdf'
        );

        res.setHeader(
            'Content-Disposition',
            'inline; filename="carta_aceptacion.pdf"'
        );

        return res.sendFile(rutaPDF);
    } catch (error) {
        console.error(
            'Error al servir carta de aceptación:',
            error
        );

        return res
            .status(error.status || 500)
            .json({
                message:
                    error.message ||
                    'Error interno al servir PDF'
            });
    }
};

module.exports = {
    getCartasGrupo,
    aceptarDesignacion,
    obtenerDocumentoCartaAceptacion
};