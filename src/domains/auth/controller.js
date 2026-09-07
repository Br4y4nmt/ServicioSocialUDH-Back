const {
    registerStudent: registerStudentService
} = require('./services/registerStudent.service');

const {
    googleLogin: googleLoginService
} = require('./services/googleLogin.service');

const {
    registerStudentByCode: registerStudentByCodeService
} = require('./services/registerStudentByCode.service');

const {
    registerTeacher: registerTeacherService
} = require('./services/registerTeacher.service');

//REGISTRO ESTUDIANTE
const registerStudent = async (req, res) => {

    const { codigo, dni, whatsapp } = req.body;

    try {

        const result = await registerStudentService({
            codigo,
            dni,
            whatsapp
        });

        return res.status(201).json(result);

    } catch (error) {

        console.error('Error registrando estudiante:', error);

        return res.status(error.statusCode || 500).json({
            message: error.message
        });
    }
};

//LOGIN CON GOOGLE
const googleLogin = async (req, res) => {
    const { token } = req.body;

    try {
        const result = await googleLoginService({ token });

        return res.json(result);
    } catch (error) {
        console.error('[Google Login] Error autenticando con Google:', error);

        return res.status(error.statusCode || 401).json({
            message: error.statusCode ? error.message : 'Token de Google inválido',
            ...(error.statusCode ? {} : { error: error.message })
        });
    }
};

//REGISTRO ESTUDIANTE POR CÓDIGO (PANEL GESTOR UDH)
const registerStudentByCode = async (req, res) => {
    const { codigo, whatsapp } = req.body;

    try {
        const result = await registerStudentByCodeService({
            codigo,
            whatsapp
        });

        return res.status(201).json(result);
    } catch (error) {
        console.error('Error registrando estudiante:', error);

        return res.status(error.statusCode || 500).json({
            message: error.message
        });
    }
};

//REGISTRO DOCENTE (PANEL GESTOR UDH)
const registerTeacher = async (req, res) => {
    const {
        email,
        dni,
        whatsapp,
        facultad_id,
        programa_academico_id
    } = req.body;

    try {
        const result = await registerTeacherService({
            email,
            dni,
            whatsapp,
            facultad_id,
            programa_academico_id
        });

        return res.status(201).json(result);
    } catch (error) {
        console.error('Error creando docente y usuario:', error);

        return res.status(error.statusCode || 500).json({
            message: error.message,
            ...(error.statusCode === 500 ? { error: error.message } : {})
        });
    }
};

module.exports = {
    registerStudent,
    googleLogin,
    registerStudentByCode,
    registerTeacher
};