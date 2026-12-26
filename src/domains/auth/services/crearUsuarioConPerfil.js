const { UniqueConstraintError } = require('sequelize');
const { Usuario, Estudiantes } = require('../../../../models');

async function crearUsuarioConPerfil(datosUsuario, ModeloPerfil, datosPerfil) {
    try {
        return await Usuario.sequelize.transaction(async transaction => {
            const usuario = await Usuario.create(datosUsuario, { transaction });
            const perfil = ModeloPerfil === Estudiantes
                ? await Estudiantes.crearParaUsuario(usuario, datosPerfil, transaction)
                : await ModeloPerfil.create({ ...datosPerfil, id_usuario: usuario.id_usuario }, { transaction });

            return { usuario, perfil };
        });
    } catch (error) {
        // Dos solicitudes pueden superar la consulta previa antes del primer INSERT.
        if (error instanceof UniqueConstraintError) {
            const conflicto = new Error('Ya existe un registro con los datos proporcionados.');
            conflicto.statusCode = 409;
            throw conflicto;
        }
        throw error;
    }
}

module.exports = { crearUsuarioConPerfil };
