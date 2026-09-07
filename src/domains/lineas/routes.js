const express = require('express');

const {
    createLinea,
    getLineas,
    updateLinea,
    deleteLinea
} = require('./controller');

const authMiddleware = require('../../../middlewares/authMiddleware');
const verificarRol = require('../../../middlewares/verificarRol');

const router = express.Router();

router.post(
    '/',
    authMiddleware,
    verificarRol('gestor-udh'),
    createLinea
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
    getLineas
);

router.put(
    '/:id_linea',
    authMiddleware,
    verificarRol('gestor-udh'),
    updateLinea
);

router.delete(
    '/:id_linea',
    authMiddleware,
    verificarRol('gestor-udh'),
    deleteLinea
);
module.exports = router;