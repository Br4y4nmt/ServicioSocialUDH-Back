const express = require('express');

const {
    createLabor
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

module.exports = router;