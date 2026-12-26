const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const { Usuario, Roles, ProgramasAcademicos, Estudiantes } = require('../../../../models');

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const googleLogin = async ({ token }) => {
    if (!token) {
        const error = new Error('Token de Google requerido');
        error.statusCode = 400;
        throw error;
    }

    let ticket;
    try {
        ticket = await client.verifyIdToken({
            idToken: token,
            audience: process.env.GOOGLE_CLIENT_ID
        });
    } catch (error) {
        if (error.response || error.code || error.cause?.code || error.name === 'GaxiosError') {
            throw Object.assign(new Error('No se pudo conectar con Google. Inténtalo más tarde.'), { statusCode: 503 });
        }
        throw Object.assign(new Error('No se pudo validar tu cuenta de Google. Vuelve a iniciar sesión.'), { statusCode: 401 });
    }

    const payload = ticket.getPayload();

    if (!payload?.email || payload.email_verified !== true) {
        throw Object.assign(new Error('Inicia sesión con un correo verificado por Google.'), { statusCode: 401 });
    }
    const { name, picture } = payload;
    const email = payload.email.trim().toLowerCase();
    const nombre_completo = name || '';

    const usuario = await Usuario.findOne({
        where: { email },
        include: [{ model: Roles }]
    });

    if (!usuario) {
        const error = new Error('Este correo no está registrado. Debes registrarte primero.');
        error.statusCode = 401;
        throw error;
    }

    let codigo_estudiante = usuario.rol_id === 3 ? null : usuario.email.split('@')[0];
    if (usuario.rol_id === 3) {
        const perfil = await Estudiantes.findOne({
            where: { id_usuario: usuario.id_usuario },
            attributes: ['codigo']
        });
        if (!perfil?.codigo) {
            throw Object.assign(new Error('Tu cuenta no tiene un perfil de estudiante vinculado. Contacta a la Oficina de SSU.'), { statusCode: 403 });
        }
        codigo_estudiante = perfil.codigo;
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
        { expiresIn: '4h' }
    );

    return {
        token: jwtToken,
        rol: usuario.Role.nombre_rol,
        id_usuario: usuario.id_usuario,
        nombre_completo,
        foto_perfil: picture,
        codigo_estudiante,
        email: usuario.email,
        programa_academico_id,
        facultad_id
    };
};

module.exports = { googleLogin };