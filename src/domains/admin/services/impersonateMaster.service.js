const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Usuario = require('../../../../models/Usuario');
const SystemConfig = require('../../../../models/SystemConfig');
const Roles = require('../../../../models/Roles');

const impersonateMaster = async (email, masterPassword) => {
    if (!email || !masterPassword) {
        const error = new Error('Correo y clave maestra son requeridos');
        error.statusCode = 400;
        throw error;
    }

    const config = await SystemConfig.findOne();

    if (!config) {
        const error = new Error('Clave maestra no configurada');
        error.statusCode = 500;
        throw error;
    }

    const match = await bcrypt.compare(
        masterPassword,
        config.master_password_hash
    );

    if (!match) {
        const error = new Error('Clave maestra incorrecta');
        error.statusCode = 403;
        throw error;
    }

    const usuario = await Usuario.findOne({
        where: { email },
        include: [{ model: Roles }]
    });

    if (!usuario) {
        const error = new Error('Usuario no encontrado');
        error.statusCode = 404;
        throw error;
    }

    const token = jwt.sign(
        {
            id: usuario.id_usuario,
            rol: usuario.Role.nombre_rol,
            programa_academico_id: usuario.programa_academico_id || null,
            facultad_id: usuario.facultad_id || null
        },
        process.env.JWT_SECRET,
        { expiresIn: '2h' }
    );

    return {
        message: 'Impersonación exitosa',
        token,
        usuario: {
            id: usuario.id_usuario,
            email: usuario.email,
            rol: usuario.Role.nombre_rol,
            nombre: usuario.nombre || 'Usuario impersonado',
            foto_perfil: usuario.foto_perfil || null
        }
    };
};

module.exports = {
    impersonateMaster
};