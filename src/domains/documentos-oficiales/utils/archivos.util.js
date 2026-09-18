const fs = require('fs');
const path = require('path');

const eliminarArchivo = async (archivo) => {
    if (!archivo?.path) return;

    try {
        if (fs.existsSync(archivo.path)) {
            await fs.promises.unlink(archivo.path);
        }
    } catch (error) {
        console.error('Error al eliminar archivo:', error);
    }
};

const corregirNombreArchivo = (nombre = '') => {
    try {
        const corregido = Buffer
            .from(nombre, 'latin1')
            .toString('utf8')
            .normalize('NFC');

        return corregido.includes('�')
            ? nombre
            : corregido;
    } catch {
        return nombre;
    }
};

const eliminarArchivoGuardado = async (rutaArchivo) => {
    if (!rutaArchivo) return;

    try {
        const rutaFisica = path.join(
            process.cwd(),
            rutaArchivo.replace(/^\/+/, '')
        );

        if (fs.existsSync(rutaFisica)) {
            await fs.promises.unlink(rutaFisica);
        }
    } catch (error) {
        console.error(
            'Error al eliminar archivo guardado:',
            error
        );
    }
};

module.exports = {
    eliminarArchivo,
    corregirNombreArchivo,
    eliminarArchivoGuardado
};