const { createContacto: registrar } = require('./services/createContacto.service');

async function createContacto(req, res) {
    try {
        const resultado = await registrar(req.body);
        return res.status(resultado.repetido ? 200 : resultado.incierto ? 202 : 201).json(resultado);
    } catch (error) {
        console.error('Error en contacto', error.name, error.original?.code);
        return res.status(error.statusCode || 500).json({
            message: error.statusCode ? error.message : 'No se pudo confirmar el envío del mensaje.'
        });
    }
}

module.exports = { createContacto };
