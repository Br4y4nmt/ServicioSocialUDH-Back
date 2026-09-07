const { Op } = require('sequelize');
const Usuarios = require('../../../../models/Usuario');
const ProgramasAcademicos = require('../../../../models/ProgramasAcademicos');

const updatePrograma = async (
    id_programa,
    {
        nombre_programa,
        id_facultad,
        email
    }
) => {
    const programa = await ProgramasAcademicos.findByPk(id_programa);

    if (!programa) {
        const error = new Error('Programa académico no encontrado');
        error.statusCode = 404;
        throw error;
    }

    if (email) {
        const usuarioExistente = await Usuarios.findOne({
            where: {
                email,
                id_usuario: {
                    [Op.ne]: programa.usuario_id
                }
            }
        });

        if (usuarioExistente) {
            const error = new Error('El correo ya está registrado por otro usuario.');
            error.statusCode = 409;
            throw error;
        }
    }

    await programa.update({
        nombre_programa,
        id_facultad,
        email
    });

    if (programa.usuario_id && email) {
        const usuario = await Usuarios.findByPk(programa.usuario_id);

        if (usuario) {
            await usuario.update({ email });
        }
    }

    return {
        message: 'Programa y usuario actualizados correctamente'
    };
};

module.exports = {
    updatePrograma
};