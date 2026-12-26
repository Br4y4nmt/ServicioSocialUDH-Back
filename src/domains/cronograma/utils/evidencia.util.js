const fs = require('fs');
const path = require('path');

const obtenerRutaEvidencia = (filename) => {
    return path.join(
        __dirname, '../../../..',
        'uploads',
        'evidencias',
        path.basename(filename)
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

// Nunca se publica una extensión proporcionada por el cliente.
async function prepararImagen(archivo) {
    const fd = await fs.promises.open(archivo.path, 'r');
    const bytes = Buffer.alloc(16);
    try {
        await fd.read(bytes, 0, bytes.length, 0);
    } finally {
        await fd.close();
    }
    const hex = bytes.toString('hex');
    const marca = bytes.toString('latin1', 4, 12);
    let extension;
    if (hex.startsWith('ffd8ff')) extension = 'jpg';
    else if (hex.startsWith('89504e470d0a1a0a')) extension = 'png';
    else if (/^GIF8[79]a/.test(bytes.toString('latin1'))) extension = 'gif';
    else if (hex.startsWith('52494646') && marca.endsWith('WEBP')) extension = 'webp';
    else if (hex.startsWith('424d')) extension = 'bmp';
    else if (/^ftyp(avis|avif)$/.test(marca)) extension = 'avif';
    else if (/^ftyp(heic|heix|hevc|hevx)$/.test(marca)) extension = 'heic';
    else if (marca === 'ftypmif1') extension = 'heif';
    else throw Object.assign(new Error('Selecciona una imagen válida, por ejemplo JPG o PNG.'), { statusCode: 400 });

    const nombre = path.parse(archivo.filename).name + '.' + extension;
    await fs.promises.rename(archivo.path, obtenerRutaEvidencia(nombre));
    archivo.filename = nombre;
}

module.exports = {
    prepararImagen,
    obtenerRutaEvidencia,
    eliminarEvidencia
};