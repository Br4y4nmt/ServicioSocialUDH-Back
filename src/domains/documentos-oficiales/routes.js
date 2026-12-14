const express = require('express');

const {
    listarReglamentosPublicos,
    getDocumentos,
    getDocumentosAdmin,
    createDocumento,
    updateDocumento,
    deleteDocumento
} = require('./controller');

const authMiddleware = require('../../../middlewares/authMiddleware');
const verificarRol = require('../../../middlewares/verificarRol');
const uploadDocumento = require(
    '../../../middlewares/documentosMulterConfig'
);

const router = express.Router();

router.get('/reglamentos-publicos', listarReglamentosPublicos);

router.get(
    '/',
    authMiddleware,
    verificarRol('alumno'),
    getDocumentos
);

router.get(
    '/admin',
    authMiddleware,
    verificarRol('gestor-udh'),
    getDocumentosAdmin
);

router.post(
    '/',
    authMiddleware,
    verificarRol('gestor-udh'),
    uploadDocumento.single('archivo'),
    createDocumento
);

router.put(
    '/:id',
    authMiddleware,
    verificarRol('gestor-udh'),
    uploadDocumento.single('archivo'),
    updateDocumento
);

router.delete(
    '/:id',
    authMiddleware,
    verificarRol('gestor-udh'),
    deleteDocumento
);
module.exports = router;