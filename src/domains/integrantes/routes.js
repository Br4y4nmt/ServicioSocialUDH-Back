const express = require('express');

const {
    getIntegrantesByTrabajo,
    getIntegrantesEstudianteActual,
    agregarIntegrantePorCodigo,
    deleteIntegrante
} = require('./controller');

const authMiddleware = require(
    '../../../middlewares/authMiddleware'
);

const verificarRol = require(
    '../../../middlewares/verificarRol'
);

const router = express.Router();

router.get(
    '/estudiante/actual',
    authMiddleware,
    verificarRol(
        'alumno',
        'docente supervisor',
        'gestor-udh'
    ),
    getIntegrantesEstudianteActual
);

router.post(
    '/gestor/agregar-por-codigo',
    authMiddleware,
    verificarRol(
        'gestor-udh'
    ),
    agregarIntegrantePorCodigo
);

router.delete(
    '/:trabajoId/:integranteId',
    authMiddleware,
    verificarRol(
        'gestor-udh'
    ),
    deleteIntegrante
);

router.get(
    '/:trabajo_social_id',
    authMiddleware,
    verificarRol(
        'alumno',
        'docente supervisor',
        'gestor-udh'
    ),
    getIntegrantesByTrabajo
);

module.exports = router;