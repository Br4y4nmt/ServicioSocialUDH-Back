const nodemailer = require('nodemailer');
const { createHash } = require('node:crypto');
const { Op, UniqueConstraintError } = require('sequelize');
const Contactos = require('../../../../models/Contactos');

const ventana = 10 * 60 * 1000;
const limpiar = v => typeof v === 'string' ? v.trim() : '';
const fallo = (statusCode, message) => Object.assign(new Error(message), { statusCode });

// La clave única decide qué petición envía el correo, incluso entre procesos distintos.
async function reservar(datos, clave_envio) {
    const where = { clave_envio };
    const previo = await Contactos.findOne({ where, useMaster: true });
    if (previo && previo.fecha_registro.getTime() <= Date.now() - ventana) {
        await Contactos.update({ clave_envio: null }, {
            where: { ...where, id_contacto: previo.id_contacto, fecha_registro: { [Op.lte]: new Date(Date.now() - ventana) } }
        });
    }
    try {
        return await Contactos.create({ ...datos, clave_envio, estado_correo: 'enviando' });
    } catch (error) {
        if (!(error instanceof UniqueConstraintError)) throw error;
        const actual = await Contactos.findOne({ where, useMaster: true });
        if (!actual) throw error;
        if (actual.estado_correo === 'fallido') {
            const [reservado] = await Contactos.update({ estado_correo: 'enviando' }, {
                where: { ...where, id_contacto: actual.id_contacto, estado_correo: 'fallido' }
            });
            if (reservado) return actual;
        }
        return null;
    }
}

async function createContacto(data) {
    const datos = {
        nombre_completo: limpiar(data?.nombre_completo),
        correo_electronico: limpiar(data?.correo_electronico).toLowerCase(),
        tipo_usuario: limpiar(data?.tipo_usuario),
        mensaje: limpiar(data?.mensaje).replace(/\r\n?/g, '\n')
    };
    if (Object.values(datos).some(v => !v)) throw fallo(400, 'Todos los campos son obligatorios');
    const clave = createHash('sha256').update(JSON.stringify(datos)).digest('hex');
    const contacto = await reservar(datos, clave);
    if (!contacto) return { message: 'Tu mensaje ya está registrado. No necesitas enviarlo nuevamente.', repetido: true };

    const where = { id_contacto: contacto.id_contacto, estado_correo: 'enviando' };
    let estado = 'enviado';
    try {
        const transporte = nodemailer.createTransport({
            service: 'gmail',
            auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
            connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 45000
        });
        const respuesta = await transporte.sendMail({
            from: { name: 'Portal SSU', address: process.env.EMAIL_USER },
            to: 'servicio.social@udh.edu.pe',
            subject: 'Nuevo mensaje desde la plataforma SSU',
            text: [
                'Nombre: ' + datos.nombre_completo, 'Correo: ' + datos.correo_electronico,
                'Tipo de usuario: ' + datos.tipo_usuario, '', datos.mensaje
            ].join('\n')
        });
        if (!respuesta.accepted?.length) estado = 'fallido';
    } catch (error) {
        // No repetir un envío que el servidor de correo pudo haber aceptado.
        estado = error.responseCode >= 400 || ['EAUTH', 'EDNS', 'ECONNECTION', 'EENVELOPE'].includes(error.code)
            ? 'fallido' : 'incierto';
        console.error('Correo de contacto', contacto.id_contacto, error.code || error.name);
    }
    await Contactos.update({ estado_correo: estado }, { where });
    if (estado === 'fallido') throw fallo(503, 'Mensaje registrado. Falló el correo. Puedes reintentar con los mismos datos.');
    if (estado === 'incierto') return { message: 'Mensaje registrado. No se pudo confirmar el correo. Evita repetir el envío.', incierto: true };
    return { message: 'Mensaje enviado correctamente' };
}

module.exports = { createContacto };
