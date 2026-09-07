const express = require('express');

const {
    registerStudent,
    googleLogin,
    registerStudentByCode,
    registerTeacher
} = require('./controller');

const authMiddleware = require('../../../middlewares/authMiddleware');

const router = express.Router();

router.post('/register', registerStudent);

router.post('/google', googleLogin);

router.post('/register-codigo', authMiddleware, registerStudentByCode);

router.post('/registrar-docente-completo', registerTeacher);

module.exports = router;