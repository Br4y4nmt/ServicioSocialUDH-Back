const express = require('express');

const {
    getCartasGrupo,
    aceptarDesignacion,
    obtenerDocumentoCartaAceptacion
} = require('./controller');

const authMiddleware = require(
    '../../../middlewares/authMiddleware'
);

const verificarRol = require(
    '../../../middlewares/verificarRol'
);

const router = express.Router();

// OBTENER CARTAS DE ACEPTACIÓN DEL GRUPO
router.get(
    '/grupo/:trabajo_id',
    authMiddleware,
    verificarRol(
        'alumno',
        'docente supervisor',
        'gestor-udh',
        'programa-academico'
    ),
    getCartasGrupo
);

// ACEPTAR DESIGNACIÓN Y GENERAR CARTA DE ACEPTACIÓN
router.post(
    '/designacion/:id/aceptar',
    authMiddleware,
    verificarRol(
        'docente supervisor'
    ),
    aceptarDesignacion
);

// OBTENER DOCUMENTO DE CARTA DE ACEPTACIÓN
router.get(
    '/documentos-trabajo/:id',
    obtenerDocumentoCartaAceptacion
);

module.exports = router;