const Usuarios = require('../../../../models/Usuario');
const ProgramasAcademicos = require('../../../../models/ProgramasAcademicos');

const createPrograma = async ({
    nombre_programa,
    id_facultad,
    email,
    whatsapp,
    dni
}) => {
    if (!nombre_programa || !id_facultad || !email || !whatsapp) {
        const error = new Error('Todos los campos son obligatorios');
        error.statusCode = 400;
        throw error;
    }

    const emailValido = /@(udh\.edu\.pe|gmail\.com)$/.test(email);

    if (!emailValido) {
        const error = new Error('El correo debe ser @udh.edu.pe o @gmail.com');
        error.statusCode = 400;
        throw error;
    }

    const usuarioExistente = await Usuarios.findOne({
        where: { email }
    });

    if (usuarioExistente) {
        const error = new Error('El correo ya está registrado');
        error.statusCode = 409;
        throw error;
    }

    const dniLimpio = dni && dni.trim() !== '' ? dni.trim() : null;

    try {
        const nuevoUsuario = await Usuarios.create({
            email,
            whatsapp,
            rol_id: 4,
            dni: dniLimpio,
            primera_vez: true
        });

        const nuevoPrograma = await ProgramasAcademicos.create({
            nombre_programa,
            id_facultad,
            email,
            usuario_id: nuevoUsuario.id_usuario
        });

        return {
            message: 'Programa y usuario creados exitosamente',
            programa: nuevoPrograma,
            usuario: nuevoUsuario
        };
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') {
            const campo = error?.errors[0]?.path;
            const valor = error?.errors[0]?.value;

            const uniqueError = new Error(
                `El valor '${valor}' ya está registrado en el campo '${campo}'`
            );

            uniqueError.statusCode = 400;
            throw uniqueError;
        }

        throw error;
    }
};

module.exports = {
    createPrograma
};