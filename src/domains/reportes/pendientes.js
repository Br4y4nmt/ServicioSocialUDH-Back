const { QueryTypes } = require('sequelize');
const db = require('../../../config/database');
const Periodo = require('../../../models/PeriodoAcademico');
const Actividad = require('../../../models/CronogramaActividad');
const { participantes, validar } = require('./estudiantes');
const { plazosVigentes } = require('../cronograma/services/plazosVigentes');
const { plazoActual } = require('../cronograma/utils/plazos');

const documentos = [
  ['aceptacion', 'estado_plan_labor_social', 'aceptado', 'carta_aceptacion_pdf', 'cartas_aceptacion'],
  ['termino', 'solicitud_termino', 'aprobada', 'carta_termino_pdf', 'cartas_termino'],
  ['certificado', 'estado_informe_final', 'aprobado', 'certificado_final', 'certificados_final_miembros'],
];

// Los archivos del responsable están en el trabajo. Cada integrante tiene su propia fila.
const faltantes = documentos.map(([tipo, campo, estado, archivo, tabla]) =>
  `(clase.tipo = '${tipo}' AND t.${campo} = '${estado}' AND (
    (r.rol <> 'integrante' AND NULLIF(TRIM(t.${archivo}), '') IS NULL)
    OR (r.rol = 'integrante' AND NOT EXISTS (
      SELECT 1 FROM ${tabla} pdf WHERE pdf.trabajo_id = r.trabajo
        AND pdf.estudiante_id = r.estudiante_id AND NULLIF(TRIM(pdf.nombre_archivo_pdf), '') IS NOT NULL
    ))
  ))`).join(' OR ');

const clases = documentos.map(([tipo]) => `SELECT '${tipo}' AS tipo`).join(' UNION ALL ');
const entrega = `CASE WHEN NOT EXISTS (SELECT 1 FROM evidencias_actividades foto WHERE foto.actividad_id = a.id) THEN 'entrega'
  WHEN a.estado = 'observado' THEN 'correccion' ELSE 'revision' END`;

async function conPlazos(filas) {
  if (!filas.length) return [];
  const actividades = await Actividad.findAll({ where: { id: filas.map(f => f.id) } });
  const vigentes = new Map((await plazosVigentes(actividades)).map(a => [a.id, a]));
  const ahora = new Date();
  return filas.map(f => {
    const actividad = vigentes.get(f.id);
    if (!actividad || f.tipo === 'revision') return f;
    const { inicio, limite, estado } = plazoActual(actividad, ahora);
    return { ...f, inicio, limite, plazo: estado, excepcional: actividad.plazo_excepcional };
  });
}

async function pendientes(q, exportar = false) {
  const esPdf = q.seccion === 'documentos';
  validar(esPdf || q.seccion === 'evidencias', 'sección');
  const tipos = esPdf ? documentos.map(([tipo]) => tipo) : ['entrega', 'correccion', 'revision'];
  const pagina = q.pagina ?? '1';
  validar(typeof pagina === 'string' && /^[1-9]\d{0,5}$/.test(pagina), 'página');
  const limite = 20;
  const params = { limite, offset: (Number(pagina) - 1) * limite };
  const filtros = ['t.anulado_en IS NULL'];
  if (q.periodo) {
    validar(typeof q.periodo === 'string' && /^[1-9]\d{0,9}$/.test(q.periodo), 'periodo');
    const periodo = await Periodo.findByPk(q.periodo);
    validar(periodo, 'periodo');
    params.periodo = periodo.id;
    filtros.push('r.periodo_academico_id = :periodo');
  }
  if (q.buscar) {
    validar(typeof q.buscar === 'string' && q.buscar.length <= 100, 'búsqueda');
    params.buscar = '%' + q.buscar.trim().replace(/[!%_]/g, '!$&') + '%';
    params.id = /^\d{1,10}$/.test(q.buscar.trim()) ? Number(q.buscar.trim()) : 0;
    const miembro = esPdf ? '' : ` OR EXISTS (SELECT 1 FROM integrantes_grupo i
      JOIN estudiantes e ON e.id_estudiante = i.estudiante_id
      WHERE i.trabajo_social_id = r.trabajo AND (e.codigo LIKE :buscar ESCAPE '!'
      OR e.nombre_estudiante LIKE :buscar ESCAPE '!'))`;
    filtros.push(`(r.trabajo = :id OR r.codigo LIKE :buscar ESCAPE '!' OR r.nombre LIKE :buscar ESCAPE '!'
      OR d.nombre_docente LIKE :buscar ESCAPE '!'${miembro})`);
  }
  const tipo = esPdf ? 'clase.tipo' : entrega;
  if (q.tipo) {
    validar(tipos.includes(q.tipo), 'tipo');
    params.tipo = q.tipo;
    filtros.push(tipo + ' = :tipo');
  }
  if (esPdf) {
    filtros.push('(' + faltantes + ')');
  } else {
    // Una evidencia por actividad, incluso si el trabajo es grupal.
    filtros.push("r.rol <> 'integrante'", "r.estado = 'aceptado'", "t.conformidad_plan_social = 'aceptado'",
      "t.solicitud_termino NOT IN ('solicitada','aprobada')", "(a.estado IS NULL OR a.estado <> 'aprobado')");
  }
  const origen = ` FROM ${participantes(false, false, true)}
    JOIN trabajo_social_seleccionado t ON t.id = r.trabajo
    ${esPdf ? 'CROSS JOIN (' + clases + ') clase' : 'JOIN cronograma_actividades a ON a.trabajo_social_id = t.id'}
    WHERE ${filtros.join(' AND ')}`;
  const consultar = sql => db.query(sql, { type: QueryTypes.SELECT, replacements: params });
  const grupos = await consultar(`SELECT ${tipo} AS categoria, COUNT(*) AS cantidad${origen} GROUP BY categoria`);
  const resumen = Object.fromEntries(tipos.map(k => [k, 0]));
  for (const grupo of grupos) resumen[grupo.categoria] = Number(grupo.cantidad);
  const total = Object.values(resumen).reduce((suma, n) => suma + n, 0);
  const filas = total ? await consultar(`SELECT r.trabajo, r.registro, pa.nombre AS periodo, r.codigo, r.nombre, r.rol, r.modalidad,
    d.nombre_docente, ${tipo} AS tipo${esPdf ? '' : ', a.id, a.actividad, a.fecha_fin AS enviada'}
    ${origen} ORDER BY r.trabajo DESC, ${esPdf ? 'r.codigo, clase.tipo' : 'a.id'}
    ${exportar ? '' : 'LIMIT :limite OFFSET :offset'}`) : [];
  if (exportar && !esPdf) {
    const resultado = [];
    for (let i = 0; i < filas.length; i += 500) {
      resultado.push(...await conPlazos(filas.slice(i, i + 500)));
    }
    return { filas: resultado };
  }
  return { resumen, total, limite, pagina: Number(pagina), filas: esPdf ? filas : await conPlazos(filas) };
}

module.exports = { pendientes };
