const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const Trabajo = require('../../../../models/TrabajoSocialSeleccionado');
const { validarPdf } = require('../../documentos/validaciones');
const { carpeta, fallo, cargarTrabajo } = require('./informe');

async function retirar(nombre) {
  if (!/^informe_final_[a-f0-9-]+\.pdf$/i.test(nombre)) return;
  try {
    const usado = await Trabajo.findOne({
      where: { informe_final_pdf: nombre }, paranoid: false, attributes: ['id'], useMaster: true,
    });
    if (!usado) await fs.unlink(path.join(carpeta, nombre));
  } catch (e) {
    if (e.code !== 'ENOENT') console.error('Limpieza pendiente del informe', nombre, e.name);
  }
}

async function guardarInformeFinal({ trabajoId, usuarioId, anterior, archivo }) {
  if (!archivo?.buffer?.length || !/\.pdf$/i.test(archivo.originalname)) {
    throw fallo(400, 'Selecciona un archivo PDF.');
  }
  try {
    await validarPdf(archivo.buffer);
  } catch {
    throw fallo(422, 'El informe está vacío, protegido o dañado. Selecciona un PDF legible.');
  }

  const nombre = 'informe_final_' + randomUUID() + '.pdf';
  let creado = false;
  let confirmando = false;
  let previo;
  try {
    await Trabajo.sequelize.transaction(async transaction => {
      const trabajo = await cargarTrabajo(trabajoId, transaction);
      if (Number(trabajo.usuario_id) !== Number(usuarioId)) {
        throw fallo(403, 'Solo el responsable puede presentar el informe final.');
      }
      previo = trabajo.informe_final_pdf;
      if ((previo || '') !== (anterior || '') ||
          (previo ? trabajo.estado_informe_final !== 'rechazado' : trabajo.estado_informe_final !== 'pendiente')) {
        throw fallo(409, 'El informe cambió o ya se presentó. Actualiza la página para consultar su estado.');
      }

      await fs.mkdir(carpeta, { recursive: true });
      const destino = await fs.open(path.join(carpeta, nombre), 'wx', 0o644);
      creado = true;
      try {
        await destino.writeFile(archivo.buffer);
        await destino.sync();
      } finally {
        await destino.close();
      }

      await trabajo.update({
        ultimo_avance: new Date(),
        informe_final_pdf: nombre,
        estado_informe_final: 'pendiente',
      }, { transaction });
      confirmando = true;
    });
  } catch (error) {
    if (!confirmando) {
      if (creado) await retirar(nombre);
      throw error;
    }
    // Una desconexión al confirmar no demuestra que MySQL haya revertido el envío.
    const vigente = await Trabajo.findByPk(trabajoId, {
      attributes: ['informe_final_pdf'], useMaster: true,
    }).catch(() => null);
    if (vigente?.informe_final_pdf !== nombre) {
      console.error('Informe pendiente de verificación', trabajoId, nombre);
      throw fallo(503, 'No se pudo confirmar el envío. Actualiza la página antes de reintentar.');
    }
  }
  if (previo) await retirar(previo);
  return { message: 'Informe final guardado correctamente', archivo: nombre };
}

module.exports = { guardarInformeFinal };
