const { estudiantes, validar } = require('./estudiantes');
const { pendientes } = require('./pendientes');
const { estadisticas } = require('./estadisticas');
const { once } = require('node:events');

const nombres = {
  estudiantes: 'Estudiantes', planes: 'Planes de trabajo', situacion: 'Situación del SSU',
  evidencias: 'Evidencias pendientes', documentos: 'Documentos pendientes',
  lineas: 'Líneas de acción', actividades: 'Actividades',
};
const etiquetas = {
  individual: 'Individual', grupal: 'Grupal', responsable: 'Responsable', integrante: 'Integrante',
  aceptado: 'Aceptada', rechazado: 'Rechazada', pendiente: 'Pendiente',
  sin_plan: 'Sin plan presentado', observado: 'Observado', aprobado: 'Aprobado',
  no_continuo: 'No continuó', en_curso: 'En curso', culminado: 'Culminó', anulado: 'Anulado',
  entrega: 'Por entregar', revision: 'Por revisar', correccion: 'Por corregir',
  aceptacion: 'Carta de aceptación', termino: 'Carta de término', certificado: 'Certificado final',
  vencido: 'Vencido', a_tiempo: 'En plazo', aun_no_habilitado: 'Próximamente', sin_fecha: 'Sin fecha',
};
const texto = clave => etiquetas[clave] || clave || '';
const hora = valor => valor ? new Date(new Date(valor).getTime() - 18000000)
  .toISOString().slice(0, 19).replace('T', ' ') : '';

async function tabla(reporte, q) {
  if (reporte === 'actividades' || reporte === 'lineas') {
    const porActividad = reporte === 'actividades';
    const datos = await estadisticas(q);
    const lineas = new Map(datos.lineas.map(l => [String(l.id), l]));
    const filtro = porActividad && q.linea;
    if (filtro) validar(lineas.has(filtro), 'línea');
    const total = (filtro ? lineas.get(filtro) : datos.total).trabajos;
    return {
      cabecera: ['Línea de acción', ...(porActividad ? ['Actividad'] : []), 'Trabajos individuales',
        'Trabajos grupales', 'Total de trabajos', 'Estudiantes únicos', 'Porcentaje de trabajos'],
      filas: datos[reporte].filter(f => !filtro || String(f.linea) === filtro),
      valores: f => [...(porActividad ? [lineas.get(String(f.linea))?.nombre, f.nombre] : [f.nombre]),
        f.individuales, f.grupales, f.trabajos, f.estudiantes, total ? f.trabajos / total : 0],
      porcentaje: true,
    };
  }
  const comun = ['Trabajo', 'Código universitario', 'Estudiante', 'Modalidad', 'Rol', 'Docente supervisor', 'Periodo académico', 'Inscripción (Perú)'];
  const persona = f => [f.trabajo, String(f.codigo ?? ''), f.nombre, texto(f.modalidad), texto(f.rol), f.nombre_docente, f.periodo || 'Sin asignar', hora(f.registro)];
  if (reporte === 'documentos' || reporte === 'evidencias') {
    const pdf = reporte === 'documentos';
    const { filas } = await pendientes({ ...q, seccion: reporte }, true);
    return {
      cabecera: [...comun, ...(pdf ? ['Documento pendiente'] :
        ['Actividad', 'Acción pendiente', 'Estado del plazo', 'Desde (Perú)', 'Hasta (Perú)', 'Enviada el', 'Plazo excepcional'])],
      filas,
      valores: f => [...persona(f), ...(pdf ? [texto(f.tipo)] :
        [f.actividad, texto(f.tipo), texto(f.plazo), hora(f.inicio), hora(f.limite), f.enviada,
          f.tipo === 'revision' ? '' : f.excepcional ? 'Sí' : 'No'])],
    };
  }
  const planes = reporte === 'planes';
  const situacion = reporte === 'situacion';
  const { filas, dias } = await estudiantes(q, planes, situacion, true);
  return {
    cabecera: [...comun, 'Facultad', 'Programa académico', 'Solicitud',
      ...(planes ? ['Estado del plan', 'En corrección'] : []),
      ...(situacion ? ['Situación', 'Último avance', 'Fecha estimada', 'Plazo (días)', 'Anulación (Perú)'] : [])],
    filas,
    valores: f => [...persona(f), f.facultad, f.programa, texto(f.estado),
      ...(planes ? [f.plan === 'pendiente' ? 'Pendiente de revisión' : texto(f.plan),
        f.plan === 'observado' && Number(f.sin_conformidad) ? 'Sí' : 'No'] : []),
      ...(situacion ? [texto(f.situacion), f.dia_avance, Number(f.estimado) ? 'Sí' : 'No', dias, hora(f.anulado_en)] : [])],
  };
}

function celdaCsv(valor) {
  let dato = String(valor ?? '');
  // Evitar que el lector interprete contenido de usuarios como fórmulas.
  if (/^[\s\u0000-\u001f]*[=+@-]/.test(dato) || /^[\t\r\n]/.test(dato)) dato = "'" + dato;
  return '"' + dato.replace(/"/g, '""') + '"';
}

async function csv(res, datos) {
  const linea = fila => fila.map(celdaCsv).join(',') + '\r\n';
  res.type('text/csv').write('\uFEFF' + linea(datos.cabecera));
  for (const fila of datos.filas) {
    if (res.destroyed) return;
    const valores = datos.valores(fila);
    if (datos.porcentaje) valores.push((valores.pop() * 100).toFixed(2) + '%');
    if (!res.write(linea(valores))) await once(res, 'drain', { signal: AbortSignal.timeout(60000) });
  }
  res.end();
}

async function excel(res, datos, titulo) {
  const ExcelJS = require('exceljs');
  res.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  const libro = new ExcelJS.stream.xlsx.WorkbookWriter({ stream: res, useStyles: true });
  const hoja = libro.addWorksheet(titulo, { views: [{ state: 'frozen', ySplit: 1 }] });
  hoja.columns = datos.cabecera.map(nombre => ({
    width: Math.max(nombre.length + 6, /Estudiante|supervisor|Facultad|Programa|Actividad|Línea/.test(nombre) ? 38 : 22),
  }));
  hoja.autoFilter = { from: { row: 1, column: 1 }, to: { row: datos.filas.length + 1, column: datos.cabecera.length } };
  const primera = hoja.addRow(datos.cabecera);
  primera.height = 26;
  primera.eachCell(c => {
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF00204D' } };
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.alignment = { vertical: 'middle' };
  });
  primera.commit();
  for (const fila of datos.filas) {
    if (res.destroyed) return;
    const registro = hoja.addRow(datos.valores(fila));
    if (datos.porcentaje) registro.getCell(datos.cabecera.length).numFmt = '0.00%';
    else registro.getCell(2).numFmt = '@';
    registro.commit();
  }
  hoja.commit();
  await libro.commit();
}

module.exports = async function exportar(req, res, next) {
  try {
    const { reporte, formato } = req.params;
    validar(Object.hasOwn(nombres, reporte), 'reporte');
    validar(['xlsx', 'csv'].includes(formato), 'formato');
    const datos = await tabla(reporte, { ...req.query, pagina: '1' });
    if (res.destroyed) return;
    if (formato === 'xlsx' && datos.filas.length >= 1048576) {
      return res.status(400).json({ message: 'Demasiadas filas para Excel. Aplica filtros o descarga el CSV.' });
    }
    res.attachment('SSU-' + reporte + '-' + hora(new Date()).slice(0, 10) + '.' + formato);
    if (formato === 'csv') await csv(res, datos);
    else await excel(res, datos, nombres[reporte]);
  } catch (error) {
    if (res.headersSent) return res.destroy();
    res.removeHeader('Content-Disposition');
    next(error);
  }
};
