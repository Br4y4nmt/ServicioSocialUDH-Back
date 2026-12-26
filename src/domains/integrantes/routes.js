const express = require('express');

const {
    consultarMiGrupo,
    cambiarModalidad,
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

router.get('/gestor/retiros', authMiddleware, verificarRol('gestor-udh'), require('./services/historialRetiros'));

router.get('/mi-grupo', authMiddleware, verificarRol('alumno'), consultarMiGrupo);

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

router.patch(
    '/gestor/:trabajoId/modalidad',
    authMiddleware,
    verificarRol('gestor-udh'),
    cambiarModalidad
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
    require('../trabajo-social/vigente'),
    getIntegrantesByTrabajo
);

module.exports = router;
