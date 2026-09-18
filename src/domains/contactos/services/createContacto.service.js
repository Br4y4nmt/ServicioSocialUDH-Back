const nodemailer = require('nodemailer');
const Contactos = require('../../../../models/Contactos');

const createContacto = async (data) => {
    const {
        nombre_completo,
        correo_electronico,
        tipo_usuario,
        mensaje
    } = data;

    if (
        !nombre_completo ||
        !correo_electronico ||
        !tipo_usuario ||
        !mensaje
    ) {
        const error = new Error('Todos los campos son obligatorios');
        error.statusCode = 400;
        throw error;
    }

    const nuevoContacto = await Contactos.create({
        nombre_completo,
        correo_electronico,
        tipo_usuario,
        mensaje
    });

    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        },
        tls: {
            rejectUnauthorized: false
        }
    });

    await transporter.sendMail({
        from: `"Portal SSU" <${process.env.EMAIL_USER}>`,
        to: 'servicio.social@udh.edu.pe',
        subject: 'Nuevo mensaje desde la plataforma SSU',
        html: `
            <div style="font-family: Arial; padding:20px;">
                <h2 style="color:#0F2F54;">Nuevo mensaje recibido</h2>

                <p><strong>Nombre:</strong> ${nombre_completo}</p>
                <p><strong>Correo:</strong> ${correo_electronico}</p>
                <p><strong>Tipo usuario:</strong> ${tipo_usuario}</p>

                <hr/>

                <p><strong>Mensaje:</strong></p>
                <p>${mensaje}</p>
            </div>
        `
    });

    return nuevoContacto;
};

module.exports = {
    createContacto
};