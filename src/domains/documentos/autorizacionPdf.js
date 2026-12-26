const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { validarPdf } = require('./validaciones');

const maxBytes = 5 * 1024 * 1024;
const fallo = (status, message) => Object.assign(new Error(message), { status, statusCode: status });

async function validarAutorizacionPdf(documento) {
  if (documento?.mimetype !== 'application/pdf' || !Buffer.isBuffer(documento.buffer)) {
    throw fallo(400, 'Adjunta el documento de autorización en PDF.');
  }
  if (documento.buffer.length > maxBytes) throw fallo(413, 'El PDF supera los 5 MB.');
  try {
    await validarPdf(documento.buffer);
  } catch {
    throw fallo(400, 'El PDF debe ser legible, tener contenido y estar sin contraseña.');
  }
}

// La operación crea el registro al final de su transacción, después de validar y bloquear.
async function conAutorizacion(Modelo, carpeta, buffer, ejecutar) {
  const nombre = randomUUID() + '.pdf';
  const ruta = path.join(carpeta, nombre);
  let creado = false;
  let resultado;
  let id;

  async function registrar(transaction, datos, respuesta) {
    await fs.mkdir(carpeta, { recursive: true, mode: 0o700 });
    const archivo = await fs.open(ruta, 'wx', 0o600);
    creado = true;
    try {
      await archivo.writeFile(buffer);
      await archivo.sync();
    } finally {
      await archivo.close();
    }
    const registro = await Modelo.create({ ...datos, documento_autorizacion: nombre }, { transaction });
    id = registro.get(Modelo.primaryKeyAttribute);
    resultado = respuesta(registro);
    return resultado;
  }

  try {
    return await ejecutar(registrar);
  } catch (error) {
    if (resultado) {
      // Después del último INSERT, la conexión pudo perderse durante COMMIT.
      const fila = await Modelo.findByPk(id, {
        attributes: ['documento_autorizacion'], useMaster: true,
      }).catch(() => null);
      if (fila?.documento_autorizacion === nombre) return resultado;
      console.error('Autorización pendiente de verificación', Modelo.tableName, id, nombre, error.name);
      throw fallo(503, 'No se pudo confirmar la operación. Consulta el historial antes de volver a intentarlo.');
    }
    if (creado) {
      await fs.unlink(ruta).catch(e => {
        if (e.code !== 'ENOENT') console.error('Autorización pendiente de limpieza', nombre, e.code);
      });
    }
    throw error;
  }
}

module.exports = { validarAutorizacionPdf, conAutorizacion, maxBytes };
