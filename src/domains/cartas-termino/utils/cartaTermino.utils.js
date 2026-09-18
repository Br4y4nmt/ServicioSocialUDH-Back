const fs = require('fs/promises');

const crearError = (
    status,
    message
) => {
    const error = new Error(
        message
    );

    error.status = status;

    return error;
};

const limpiarTexto = (
    value
) => {
    return String(
        value ?? ''
    ).trim();
};

const obtenerBaseUrl = (
    req
) => {
    const protocolo =
        req.headers[
            'x-forwarded-proto'
        ]
            ?.split(',')[0]
            ?.trim() ||
        req.protocol;

    return `${protocolo}://${req.get('host')}`;
};

const eliminarArchivoSiExiste = async (
    rutaArchivo
) => {
    try {
        await fs.unlink(
            rutaArchivo
        );
    } catch (error) {
        if (
            error.code !== 'ENOENT'
        ) {
            console.error(
                'Error al eliminar archivo:',
                rutaArchivo,
                error
            );
        }
    }
};

module.exports = {
    crearError,
    limpiarTexto,
    obtenerBaseUrl,
    eliminarArchivoSiExiste
};