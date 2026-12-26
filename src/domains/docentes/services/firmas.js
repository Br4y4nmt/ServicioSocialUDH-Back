const fs = require('fs/promises');
const path = require('path');
const { randomUUID } = require('crypto');
const { PNG } = require('pngjs');
const jpeg = require('jpeg-js');
const Docentes = require('../../../../models/Docentes');

const carpeta = path.resolve(__dirname, '../../../../uploads/firmas');

function validarImagen({ buffer, mimetype }) {
    try {
        if (mimetype === 'image/png') {
            const pixeles = buffer.readUInt32BE(16) * buffer.readUInt32BE(20);
            if (!pixeles || pixeles > 16000000) throw new Error();
            PNG.sync.read(buffer);
            return 'png';
        }
        if (mimetype === 'image/jpeg') {
            jpeg.decode(buffer, {
                maxResolutionInMP: 16, maxMemoryUsageInMB: 192, tolerantDecoding: false
            });
            return 'jpg';
        }
    } catch {
        // Rechazar archivos dañados antes de modificar el perfil.
    }
    throw Object.assign(new Error('Sube una imagen PNG o JPEG válida de hasta 16 megapíxeles.'), { statusCode: 400 });
}

async function guardarFirma(archivo) {
    const extension = validarImagen(archivo);
    await fs.mkdir(carpeta, { recursive: true });
    const nombre = 'firma-' + randomUUID() + '.' + extension;
    const ruta = path.join(carpeta, nombre);
    const destino = await fs.open(ruta, 'wx');
    try {
        try {
            await destino.writeFile(archivo.buffer);
            await destino.sync();
        } finally {
            await destino.close();
        }
    } catch (error) {
        await fs.unlink(ruta).catch(e => console.error('Firma incompleta', e.code));
        throw error;
    }
    return nombre;
}

async function retirarSiLibre(nombre) {
    if (!nombre || !/^[\w.-]+\.(png|jpe?g)$/i.test(nombre)) return;
    try {
        const referencia = await Docentes.findOne({
            where: { firma_digital: nombre }, attributes: ['id_docente'], useMaster: true
        });
        if (!referencia) await fs.unlink(path.join(carpeta, nombre));
    } catch (error) {
        if (error.code !== 'ENOENT') console.error('Limpieza de firma pendiente', error.code || error.name);
    }
}

module.exports = { guardarFirma, retirarSiLibre };
