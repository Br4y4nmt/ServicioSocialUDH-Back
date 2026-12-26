const { altaEstudiante } = require('./altaEstudiante');

async function registerStudentByCode({ codigo, whatsapp }) {
    await altaEstudiante({ codigo, whatsapp }, { porCodigo: true });
    return { message: 'Estudiante registrado correctamente' };
}

module.exports = { registerStudentByCode };
