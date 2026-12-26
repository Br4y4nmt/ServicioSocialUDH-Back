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

function atender(servicio, campos, estado) {
    return async (req, res, next) => {
        const datos = Object.fromEntries(campos.map(campo => [campo, req.body?.[campo]]));
        try {
            const resultado = await servicio(datos);
            return res.status(estado).json(resultado);
        } catch (error) {
            if ((error.statusCode >= 400 && error.statusCode < 500) || error.statusCode === 503) {
                return res.status(error.statusCode).json({ message: error.message });
            }
            return next(error);
        }
    };
}

const registerStudent = atender(registerStudentService, ['codigo', 'dni', 'whatsapp'], 201);
const googleLogin = atender(googleLoginService, ['token'], 200);
const registerStudentByCode = atender(registerStudentByCodeService, ['codigo', 'whatsapp'], 201);
const registerTeacher = atender(registerTeacherService,
    ['email', 'dni', 'whatsapp', 'facultad_id', 'programa_academico_id'], 201);

module.exports = {
    registerStudent,
    googleLogin,
    registerStudentByCode,
    registerTeacher
};