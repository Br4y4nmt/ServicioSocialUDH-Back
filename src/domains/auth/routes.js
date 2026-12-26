const express = require('express');

const {
    registerStudent,
    googleLogin,
    registerStudentByCode,
    registerTeacher
} = require('./controller');

const authMiddleware = require('../../../middlewares/authMiddleware');

const verificarPermisoEstudiante = require('../../../middlewares/verificarPermisoEstudiante');

const router = express.Router();

router.post('/register', registerStudent);

router.post('/google', googleLogin);

router.post('/register-codigo', authMiddleware, verificarPermisoEstudiante, registerStudentByCode);

router.post('/registrar-docente-completo', registerTeacher);

module.exports = router;