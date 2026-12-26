const SystemConfig = require('../../../../models/SystemConfig');
const { altaEstudiante } = require('./altaEstudiante');

async function registerStudent({ codigo, dni, whatsapp }) {
    if (!codigo || !dni || !whatsapp) {
        throw Object.assign(new Error('Completa el código, el DNI y el WhatsApp.'), { statusCode: 400 });
    }
    const config = await SystemConfig.findByPk(1);
    if (!config || Number(config.registro_habilitado) === 0) {
        throw Object.assign(new Error('El registro de estudiantes está deshabilitado temporalmente'), { statusCode: 403 });
    }
    await altaEstudiante({ codigo, dni, whatsapp });
    return { message: 'Usuario y estudiante registrados correctamente' };
}

module.exports = { registerStudent };
