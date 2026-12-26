const { Usuario, ProgramasAcademicos } = require('../../../../models');
const { ROL_PROGRAMA, validarCorreo, guardarPrograma, errorPrograma } = require('./cuentaPrograma');

async function updatePrograma(id_programa, { nombre_programa, id_facultad, email }) {
    return guardarPrograma(async transaction => {
        const opciones = { transaction, lock: transaction.LOCK.UPDATE };
        const programa = await ProgramasAcademicos.findByPk(id_programa, opciones);
        if (!programa) throw errorPrograma(404, 'Programa académico no encontrado');

        if (email != null && (email !== '' || programa.usuario_id)) {
            const correo = validarCorreo(email);
            const usuario = await Usuario.findByPk(programa.usuario_id, opciones);
            if (!usuario || usuario.rol_id !== ROL_PROGRAMA) {
                throw errorPrograma(409, 'Este programa necesita una cuenta propia para registrar su correo.');
            }
            await usuario.update({ email: correo }, { transaction });
        }
        await programa.update({ nombre_programa, id_facultad }, { transaction });
        return { message: 'Programa académico actualizado correctamente' };
    });
}

module.exports = { updatePrograma };
