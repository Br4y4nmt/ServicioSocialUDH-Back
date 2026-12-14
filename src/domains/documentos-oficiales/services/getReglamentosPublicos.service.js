const path = require('path');
const fs = require('fs/promises');
const { getDocumentos } = require('./getDocumentos.service');

const titulos = [
    'Reglamento General de Estudios',
    'Reglamento Oficial del Servicio Social'
];

const normalizar = titulo => titulo.trim().replace(/\s+/g, ' ').toUpperCase();

async function getReglamentosPublicos() {
    const documentos = await getDocumentos();
    return Promise.all(titulos.map(async titulo => {
        const documento = documentos.find(doc =>
            doc.tipo === 'PDF' && normalizar(doc.titulo) === normalizar(titulo)
        );
        const ruta = documento?.ruta_archivo;
        if (ruta && /^\/uploads\/documentos\/[\w.-]+\.pdf$/i.test(ruta)) {
            const archivo = path.join(__dirname, '../../../..', ruta);
            const info = await fs.stat(archivo).catch(error => {
                if (error.code !== 'ENOENT') throw error;
                return null;
            });
            if (info?.isFile()) return { titulo, ruta_archivo: ruta };
        }
        return { titulo, ruta_archivo: null };
    }));
}

module.exports = { getReglamentosPublicos };
