const fs = require('node:fs/promises');
const path = require('node:path');
const { fallo } = require('../services/permisosEvidencia');
const { maxBytes } = require('../../documentos/autorizacionPdf');
const carpeta = path.resolve(__dirname, '../../../../privado/habilitaciones_evidencias');

async function leerPDF(nombre) {
  const ausente = () => fallo(404, 'Documento de autorización no disponible.');
  // Solo aceptar nombres generados por el sistema, nunca rutas del cliente.
  if (typeof nombre !== 'string' || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\.pdf$/.test(nombre)) {
    throw ausente();
  }
  const ruta = path.join(carpeta, nombre);
  try {
    const info = await fs.lstat(ruta);
    if (!info.isFile() || info.size > maxBytes) throw ausente();
    const archivo = await fs.open(ruta, 'r');
    try {
      const actual = await archivo.stat();
      if (!actual.isFile() || actual.dev !== info.dev || actual.ino !== info.ino || actual.size > maxBytes) {
        throw ausente();
      }
      const contenido = await archivo.readFile();
      if (contenido.toString('latin1', 0, 5) !== '%PDF-') throw ausente();
      return contenido;
    } finally {
      await archivo.close();
    }
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') throw ausente();
    throw error;
  }
}

module.exports = { carpeta, leerPDF, maxBytes };
