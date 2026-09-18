const {
    createContacto: createContactoService
} = require('./services/createContacto.service');

const createContacto = async (req, res) => {
    try {
        const nuevoContacto =
            await createContactoService(req.body);

        return res.status(201).json({
            message: 'Mensaje enviado correctamente',
            data: nuevoContacto
        });
    } catch (error) {
        console.error('Error en contacto:', error);

        return res.status(
            error.statusCode || 500
        ).json({
            message:
                error.statusCode
                    ? error.message
                    : 'Error al enviar mensaje',
            error:
                error.statusCode
                    ? undefined
                    : error.message
        });
    }
};

module.exports = {
    createContacto
};