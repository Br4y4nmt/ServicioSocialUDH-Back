const fs = require('node:fs/promises');
const path = require('node:path');
const { QueryTypes, Transaction } = require('sequelize');
const db = require('../../../../config/database');

const raiz = path.resolve(__dirname, '../../../..');
const dia = 24 * 60 * 60 * 1000;
const fuentes = [
  ['trabajo_social_seleccionado', 'id', {
    carta_aceptacion_pdf: 'uploads/cartas_aceptacion',
    carta_termino_pdf: 'uploads/cartas_termino',
    certificado_final: 'uploads/certificados_finales',
    archivo_plan_social: 'uploads/planes_labor_social',
    informe_final_pdf: 'uploads/informes_finales',
  }],
  ['cartas_aceptacion', 'trabajo_id', { nombre_archivo_pdf: 'uploads/cartas_aceptacion' }],
  ['cartas_termino', 'trabajo_id', { nombre_archivo_pdf: 'uploads/cartas_termino_integrantes' }],
  ['certificados_final_miembros', 'trabajo_id', { nombre_archivo_pdf: 'uploads/certificados_finales_miembros' }],
  ['cronograma_actividades', 'id', { evidencia: 'uploads/evidencias' }],
  ['docentes', 'id_docente', { firma_digital: 'uploads/firmas' }],
  ['documentos_oficiales', 'id_documento', { nombre_archivo: 'uploads/documentos', ruta_archivo: 'uploads/documentos' }],
  ['borradores_plan', 'trabajo_social_id', { archivo_convenio: 'privado/borradores_plan' }],
  ['registros_excepcionales', 'id_registro_excepcional', { documento_autorizacion: 'privado/registros_excepcionales' }],
  ['habilitaciones_evidencias', 'id', { documento_autorizacion: 'privado/habilitaciones_evidencias' }],
];

const clave = nombre => process.platform === 'win32' ? nombre.toLowerCase() : nombre;

async function referencias() {
  const carpetas = new Map();
  const historicos = new Set();
  const invalidos = [];
  // Consultar también expedientes anulados y documentos no publicados.
  await db.transaction({ isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ }, async transaction => {
    const consultar = sql => db.query(sql, { transaction, type: QueryTypes.SELECT });
    for (const [tabla, id, campos] of fuentes) {
      const columnas = Object.keys(campos);
      const filas = await consultar('SELECT ' + [id, ...columnas].join(', ') + ' FROM ' + tabla +
        ' WHERE ' + columnas.map(c => c + ' IS NOT NULL').join(' OR '));
      for (const [campo, carpeta] of Object.entries(campos)) {
        if (!carpetas.has(carpeta)) carpetas.set(carpeta, new Map());
        const mapa = carpetas.get(carpeta);
        for (const fila of filas) {
          if (!fila[campo]) continue;
          const valor = String(fila[campo]).replaceAll('\\', '/');
          const nombre = path.posix.basename(valor);
          const origen = tabla + '.' + id + '=' + fila[id];
          if (!nombre || nombre === '.' || nombre === '..' ||
              (valor !== nombre && valor !== '/' + carpeta + '/' + nombre && valor !== carpeta + '/' + nombre)) {
            invalidos.push({ carpeta, nombre: campo, origen, estado: 'invalido' });
          }
          if (nombre) mapa.set(clave(nombre), { nombre, origen });
        }
      }
    }
    // El respaldo observado es opcional y se identifica por trabajo y observación.
    const observados = new Map();
    carpetas.set('privado/planes_observados', observados);
    for (const fila of await consultar("SELECT id, trabajo_id FROM observaciones_trabajo_social WHERE tipo='conformidad'")) {
      const nombre = fila.trabajo_id + '-' + fila.id + '.pdf';
      observados.set(nombre, { nombre, opcional: true, origen: 'Observación ' + fila.id });
    }
    // Proteger versiones anteriores, regularizaciones y documentos de integrantes retirados.
    function proteger(valor) {
      if (typeof valor === 'string' && /\.pdf$/i.test(valor)) {
        historicos.add(clave(path.posix.basename(valor.replaceAll('\\', '/'))));
      } else if (valor && typeof valor === 'object') {
        Object.values(valor).forEach(proteger);
      }
    }
    for (const { detalle } of await consultar('SELECT detalle FROM procedimientos_ssu')) {
      proteger(typeof detalle === 'string' ? JSON.parse(detalle) : detalle);
    }
  });
  return { carpetas, historicos, invalidos };
}

async function revisarDirectorio(carpeta) {
  let ruta = raiz;
  for (const parte of carpeta.split('/')) {
    ruta = path.join(ruta, parte);
    const info = await fs.lstat(ruta);
    if (info.isSymbolicLink() || !info.isDirectory()) throw new Error('Directorio no permitido');
  }
  return fs.readdir(ruta, { withFileTypes: true });
}

async function analizar() {
  const inicio = Date.now();
  const { carpetas, historicos, invalidos } = await referencias();
  const filas = [...invalidos];
  let revisados = 0;
  let protegidos = 0;
  for (const [carpeta, mapa] of carpetas) {
    let entradas;
    try {
      entradas = await revisarDirectorio(carpeta);
    } catch (e) {
      if (e.code !== 'ENOENT') {
        filas.push({ carpeta, estado: 'inaccesible', nombre: 'Carpeta completa' });
        continue;
      }
      entradas = [];
    }
    for (const entrada of entradas) {
      const nombre = entrada.name;
      const llave = clave(nombre);
      const ref = mapa.get(llave);
      mapa.delete(llave);
      const fila = { carpeta, nombre, origen: ref?.origen };
      if (nombre === '.gitkeep' || nombre === '.gitignore') continue;
      if (!entrada.isFile()) {
        filas.push({ ...fila, estado: 'omitido' });
        continue;
      }
      try {
        const info = await fs.lstat(path.join(raiz, carpeta, nombre));
        if (!info.isFile()) {
          filas.push({ ...fila, estado: 'omitido' });
          continue;
        }
        revisados++;
        fila.bytes = info.size;
        fila.modificado = info.mtime;
        if (!info.size) filas.push({ ...fila, estado: 'vacio' });
        else if (ref || historicos.has(llave)) protegidos++;
        else if (!/\.(pdf|png|jpe?g|webp|bmp|heic|heif|gif|avif)$/i.test(nombre)) {
          filas.push({ ...fila, estado: 'omitido' });
        } else {
          const reciente = Math.max(info.mtimeMs, info.ctimeMs) > inicio - dia;
          filas.push({ ...fila, estado: reciente ? 'reciente' : 'sinReferencia' });
        }
      } catch {
        filas.push({ ...fila, estado: 'inaccesible' });
      }
    }
    for (const ref of mapa.values()) {
      if (!ref.opcional) filas.push({ carpeta, ...ref, estado: 'faltante' });
    }
  }
  return { fecha: new Date(), carpetas: carpetas.size, revisados, protegidos, filas };
}

// Evitar recorridos simultáneos del disco dentro del mismo proceso.
let enCurso;
function auditarArchivos() {
  if (!enCurso) enCurso = analizar().finally(() => { enCurso = null; });
  return enCurso;
}

module.exports = { auditarArchivos };
