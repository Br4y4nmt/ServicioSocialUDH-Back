const express = require('express');

const {
    createLabor,
    updateLabor,
    deleteLabor,
    getLabores,
    getLaboresByLinea
} = require('./controller');

const authMiddleware = require('../../../middlewares/authMiddleware');
const verificarRol = require('../../../middlewares/verificarRol');

const router = express.Router();

router.post(
    '/',
    authMiddleware,
    verificarRol('gestor-udh', 'programa-academico'),
    createLabor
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
    getLabores
);

router.get(
    '/linea/:id_linea',
    authMiddleware,
    verificarRol(
        'gestor-udh',
        'docente supervisor',
        'alumno',
        'programa-academico'
    ),
    getLaboresByLinea
);

router.put(
    '/:id_labores',
    authMiddleware,
    verificarRol('gestor-udh', 'programa-academico'),
    updateLabor
);

router.delete(
    '/:id_labores',
    authMiddleware,
    verificarRol('gestor-udh', 'programa-academico'),
    deleteLabor
);



module.exports = router;