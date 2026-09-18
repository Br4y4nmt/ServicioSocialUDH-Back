const fs = require('fs');
const path = require('path');

const obtenerRutaEvidencia = (filename) => {
    return path.join(
        process.cwd(),
        'uploads',
        'evidencias',
        filename
    );
};

const eliminarEvidencia = async (filename) => {
    if (!filename) return;

    const rutaArchivo = obtenerRutaEvidencia(filename);

    try {
        if (fs.existsSync(rutaArchivo)) {
            await fs.promises.unlink(rutaArchivo);
        }
    } catch (error) {
        console.error(
            'Error al eliminar evidencia:',
            error
        );
    }
};

module.exports = {
    obtenerRutaEvidencia,
    eliminarEvidencia
};