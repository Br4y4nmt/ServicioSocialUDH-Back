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

const obtenerBaseUrl = () => {
    const baseUrl = process.env.BASE_URL?.replace(
        /\/+$/,
        ''
    );

    if (!baseUrl) {
        throw new Error(
            'BASE_URL no está configurada en el archivo .env'
        );
    }

    return baseUrl;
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