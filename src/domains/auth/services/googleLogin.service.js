const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const { Usuario, Roles, ProgramasAcademicos } = require('../../../../models');

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const googleLogin = async ({ token }) => {
    if (!token) {
        const error = new Error('Token de Google requerido');
        error.statusCode = 400;
        throw error;
    }

    const ticket = await client.verifyIdToken({
        idToken: token,
        audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();

    const { email, name, picture } = payload;
    const nombre_completo = name || '';
    const codigo_estudiante = email.split('@')[0];

    const usuario = await Usuario.findOne({
        where: { email },
        include: [{ model: Roles }]
    });

    if (!usuario) {
        const error = new Error('Este correo no está registrado. Debes registrarte primero.');
        error.statusCode = 401;
        throw error;
    }

    let programa_academico_id = null;
    let facultad_id = null;

    if (usuario.rol_id === 4) {
        const programa = await ProgramasAcademicos.findOne({
            where: { usuario_id: usuario.id_usuario }
        });

        if (programa) {
            programa_academico_id = programa.id_programa;
            facultad_id = programa.id_facultad;
        }
    }

    const jwtToken = jwt.sign(
        {
            id: usuario.id_usuario,
            rol: usuario.Role.nombre_rol,
            programa_academico_id,
            facultad_id
        },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
    );

    return {
        token: jwtToken,
        rol: usuario.Role.nombre_rol,
        id_usuario: usuario.id_usuario,
        nombre_completo,
        foto_perfil: picture,
        codigo_estudiante,
        email,
        programa_academico_id,
        facultad_id
    };
};

module.exports = { googleLogin };