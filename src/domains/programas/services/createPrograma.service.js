const { Usuario, ProgramasAcademicos } = require('../../../../models');
const { ROL_PROGRAMA, validarCorreo, guardarPrograma, errorPrograma } = require('./cuentaPrograma');

async function createPrograma({ nombre_programa, id_facultad, email, whatsapp, dni }) {
    if (!nombre_programa || !id_facultad || !whatsapp) {
        throw errorPrograma(400, 'Todos los campos son obligatorios');
    }
    const correo = validarCorreo(email);
    return guardarPrograma(async transaction => {
        const usuario = await Usuario.create({
            email: correo, whatsapp, rol_id: ROL_PROGRAMA, dni: dni?.trim() || null, primera_vez: true
        }, { transaction });
        const programa = await ProgramasAcademicos.create({
            nombre_programa, id_facultad, usuario_id: usuario.id_usuario
        }, { transaction });
        return {
            message: 'Programa y usuario creados exitosamente',
            programa: { ...programa.toJSON(), email: usuario.email },
            usuario
        };
    });
}

module.exports = { createPrograma };
