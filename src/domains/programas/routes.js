const express = require('express');

const {
    createPrograma,
    deletePrograma,
    updatePrograma,
    getProgramas,
    getProgramasByFacultad
} = require('./controller');

const authMiddleware = require('../../../middlewares/authMiddleware');
const verificarRol = require('../../../middlewares/verificarRol');

const router = express.Router();


router.get(
    '/facultad/:id_facultad',
    authMiddleware,
    verificarRol(
        'gestor-udh',
        'programa-academico',
        'docente supervisor',
        'alumno'
    ),
    getProgramasByFacultad
);

router.post(
    '/',
    authMiddleware,
    verificarRol('gestor-udh'),
    createPrograma
);

router.delete(
    '/:id_programa',
    authMiddleware,
    verificarRol('gestor-udh'),
    deletePrograma
);


router.put(
    '/:id_programa',
    authMiddleware,
    verificarRol('gestor-udh'),
    updatePrograma
);

router.get(
    '/',
    authMiddleware,
    verificarRol(
        'gestor-udh',
        'programa-academico',
        'docente supervisor',
        'alumno'
    ),
    getProgramas
);


module.exports = router;