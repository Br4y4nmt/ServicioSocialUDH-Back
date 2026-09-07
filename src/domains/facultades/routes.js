const express = require('express');

const {
    createFacultad,
    getFacultades,
    updateFacultad,
    deleteFacultad
} = require('./controller');

const authMiddleware = require('../../../middlewares/authMiddleware');
const verificarRol = require('../../../middlewares/verificarRol');

const router = express.Router();

router.post(
    '/',
    authMiddleware,
    verificarRol('gestor-udh'),
    createFacultad
);

router.get(
    '/',
    authMiddleware,
    verificarRol(
        'gestor-udh',
        'docente supervisor',
        'alumno',
        'programa-academico'
    ),
    getFacultades
);

router.put(
    '/:id_facultad',
    authMiddleware,
    verificarRol('gestor-udh'),
    updateFacultad
);

router.delete(
    '/:id_facultad',
    deleteFacultad
);

module.exports = router;