const db = require('../../../config/database');
const Aviso = require('../../../models/NotificacionSSU');
const { candidatos } = require('./avisos');
const { plazosAvisos } = require('./index');

const titulos = {
  solicitud: 'Solicitud de designación', carga_plan: 'Plan pendiente de carga',
  revision_plan: 'Plan por revisar', actividad: 'Actividad por vencer',
  observacion: 'Evidencia observada', correccion: 'Corrección por vencer',
  documentos: 'Documento pendiente',
};

async function sincronizar() {
  const lista = await candidatos(plazosAvisos(process.env));
  const correcciones = new Set(lista.filter(a => a.tipo === 'correccion').map(a => a.actividad));
  const actuales = new Map();
  for (const a of lista) {
    if (a.tipo === 'observacion' && correcciones.has(a.actividad)) continue;
    actuales.set(a.clave, {
      clave: a.clave, usuario_id: a.usuario, trabajo_social_id: a.trabajo,
      tipo: a.tipo, titulo: titulos[a.tipo], mensaje: a.texto, vigente: true,
    });
  }
  await db.transaction(async transaction => {
    const previos = await Aviso.findAll({
      where: { vigente: true }, attributes: ['id', 'clave', 'mensaje'], transaction, raw: true,
    });
    const archivar = [];
    for (const fila of previos) {
      const actual = actuales.get(fila.clave);
      if (!actual) archivar.push(fila.id);
      else if (actual.mensaje === fila.mensaje) actuales.delete(fila.clave);
    }
    if (archivar.length) {
      await Aviso.update({ vigente: false }, { where: { id: archivar }, transaction });
    }
    const cambios = [...actuales.values()];
    for (let i = 0; i < cambios.length; i += 500) {
      await Aviso.bulkCreate(cambios.slice(i, i + 500), {
        transaction, updateOnDuplicate: ['vigente', 'mensaje', 'titulo'],
      });
    }
  });
}

function iniciarAvisos() {
  async function ciclo() {
    try { await sincronizar(); }
    catch (e) { console.error('SSU: error al guardar avisos', e.original?.code || e.name); }
    finally { setTimeout(ciclo, 60000).unref(); }
  }
  ciclo();
}

module.exports = { iniciarAvisos, sincronizar };
