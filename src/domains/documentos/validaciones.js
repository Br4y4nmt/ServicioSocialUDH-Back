const fs = require('fs/promises');
const path = require('path');
const { PDFDocument, PDFArray, PDFStream } = require('pdf-lib');

function errorDocumento(status, message) {
  return Object.assign(new Error(message), { status, statusCode: status });
}

async function leerFirmaDocente(nombre) {
  if (!nombre || path.basename(nombre) !== nombre) {
    throw errorDocumento(409, 'El docente debe registrar su firma escaneada en Mi Perfil.');
  }
  let imagen;
  try {
    imagen = await fs.readFile(path.join(__dirname, '../../../uploads/firmas', nombre));
  } catch {
    throw errorDocumento(409, 'No se pudo leer la firma del docente. Revisa el archivo en Mi Perfil.');
  }
  const png = imagen.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
  const jpeg = imagen.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'));
  if (!png && !jpeg) throw errorDocumento(409, 'La firma del docente debe ser una imagen PNG o JPEG válida.');
  return 'data:image/' + (png ? 'png' : 'jpeg') + ';base64,' + imagen.toString('base64');
}

async function validarImagenes(page) {
  const resultado = await page.evaluate(async () => {
    const firma = document.querySelector('img.firma-imagen');
    if (!firma) return 'firma';
    for (const imagen of document.images) {
      try {
        await imagen.decode();
        if (imagen.naturalWidth && imagen.naturalHeight) continue;
      } catch {
        // La imagen puede existir en disco pero estar dañada.
      }
      return imagen === firma ? 'firma' : 'imagen';
    }
    return 'ok';
  });
  if (resultado === 'firma') throw errorDocumento(409, 'La firma no se pudo visualizar. Revisa la imagen antes de generar el documento.');
  if (resultado !== 'ok') throw errorDocumento(409, 'No se pudo cargar una imagen del documento. Revisa el logotipo y el código QR.');
}

async function leerPdf(ruta) {
  let bytes;
  try {
    bytes = await fs.readFile(ruta);
  } catch (error) {
    if (error.code === 'ENOENT') throw errorDocumento(404, 'El archivo PDF no se encuentra en el servidor.');
    throw errorDocumento(503, 'No se puede leer el PDF. Revisa los permisos del servidor.');
  }
  return validarPdf(bytes);
}

async function validarPdf(bytes) {
  try {
    const final = /startxref\s+(\d+)\s+%%EOF\s*$/.exec(bytes.subarray(-1024).toString('latin1'));
    if (bytes.toString('latin1', 0, 5) !== '%PDF-' || !final || Number(final[1]) >= bytes.length) {
      throw new Error('Estructura incompleta');
    }
    const pdf = await PDFDocument.load(bytes, { throwOnInvalidObject: true, updateMetadata: false });
    const paginas = pdf.getPages();
    const conContenido = flujo => flujo instanceof PDFStream && flujo.getContentsSize() > 0;
    if (paginas.length && paginas.some(pagina => {
      const contenido = pagina.node.Contents();
      if (contenido instanceof PDFArray) {
        return contenido.asArray().some(ref => conContenido(pdf.context.lookup(ref)));
      }
      return conContenido(contenido);
    })) return bytes;
  } catch {
    // Nunca entregar un archivo parcialmente escrito o ilegible como PDF válido.
  }
  throw errorDocumento(422, 'PDF dañado o vacío. Solicita su regeneración en Control de documentos.');
}

async function enviarPdf(res, ruta, nombre) {
  const bytes = await leerPdf(ruta);
  res.set('Cache-Control', 'private, no-store');
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Content-Disposition', 'inline; filename="' + nombre + '"');
  return res.type('application/pdf').send(bytes);
}

module.exports = { leerFirmaDocente, validarImagenes, validarPdf, leerPdf, enviarPdf };
