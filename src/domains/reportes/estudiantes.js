const { QueryTypes } = require('sequelize');
const Config = require('../../../models/SystemConfig');
const Periodo = require('../../../models/PeriodoAcademico');
const db = require('../../../config/database');

// Solo los expedientes previos a la migración necesitan estimar el último avance.
// fecha_fin ya es una fecha peruana; los DATETIME de Sequelize se guardan en UTC.
const expedientes = `(
  SELECT base.*, CASE
    WHEN base.anulado_en IS NOT NULL THEN 'anulado'
    WHEN base.estado_informe_final = 'aprobado' AND NULLIF(TRIM(base.certificado_final), '') IS NOT NULL THEN 'culminado'
    WHEN :dias IS NOT NULL AND DATEDIFF(:hoy, base.dia_avance) > :dias THEN 'no_continuo'
    ELSE 'en_curso'
  END AS situacion
  FROM (
    SELECT tr.*, COALESCE(DATE(DATE_SUB(tr.ultimo_avance, INTERVAL 5 HOUR)),
      GREATEST(
        DATE(DATE_SUB(COALESCE(tr.updatedAt, tr.createdAt), INTERVAL 5 HOUR)),
        COALESCE(DATE(DATE_SUB(b.updatedAt, INTERVAL 5 HOUR)), '1000-01-01'),
        COALESCE((SELECT MAX(c.fecha_fin) FROM cronograma_actividades c
          WHERE c.trabajo_social_id = tr.id AND EXISTS (
            SELECT 1 FROM evidencias_actividades foto WHERE foto.actividad_id = c.id)), '1000-01-01')
      )
    ) AS dia_avance
    FROM trabajo_social_seleccionado tr
    LEFT JOIN borradores_plan b ON b.trabajo_social_id = tr.id
    WHERE tr.anulado_en IS NOT NULL OR tr.estado_plan_labor_social = 'aceptado'
  ) base
)`;

const columnasSituacion = ', t.situacion, t.dia_avance, t.ultimo_avance IS NULL AS estimado, t.anulado_en';

// Una participación por estudiante y trabajo. El responsable no está en integrantes_grupo.
const participantes = (planes, situacion = false, incluirId = false) => `(
  SELECT t.id AS trabajo, t.createdAt AS registro, t.periodo_academico_id, t.tipo_servicio_social AS modalidad,
    t.estado_plan_labor_social AS estado, t.docente_id, ${incluirId ? 'e.id_estudiante AS estudiante_id,' : ''} TRIM(e.codigo) AS codigo,
    e.nombre_estudiante AS nombre, f.nombre_facultad AS facultad, p.nombre_programa AS programa,
    IF(t.tipo_servicio_social = 'grupal', 'responsable', 'individual') AS rol
    ${planes ? ', ' + clasificacion + ' AS plan, t.conformidad_plan_social IS NULL AS sin_conformidad' : ''}
    ${situacion ? columnasSituacion : ''}
  FROM ${situacion ? expedientes : 'trabajo_social_seleccionado'} t
  JOIN estudiantes e ON e.id_usuario = t.usuario_id
  LEFT JOIN facultades f ON f.id_facultad = t.facultad_id
  LEFT JOIN programas_academicos p ON p.id_programa = t.programa_academico_id
  WHERE ${situacion ? "1=1" : 't.anulado_en IS NULL'}
  UNION ALL
  SELECT t.id, t.createdAt, t.periodo_academico_id, t.tipo_servicio_social, t.estado_plan_labor_social, t.docente_id,
    ${incluirId ? 'e.id_estudiante,' : ''} TRIM(e.codigo),
    e.nombre_estudiante,
    f.nombre_facultad,
    p.nombre_programa, 'integrante'
    ${planes ? ', ' + clasificacion + ', t.conformidad_plan_social IS NULL' : ''}
    ${situacion ? columnasSituacion : ''}
  FROM ${situacion ? expedientes : 'trabajo_social_seleccionado'} t
  JOIN integrantes_grupo i ON i.trabajo_social_id = t.id
  JOIN estudiantes e ON e.id_estudiante = i.estudiante_id
  LEFT JOIN programas_academicos p ON p.id_programa = e.programa_academico_id
  LEFT JOIN facultades f ON f.id_facultad = p.id_facultad
  WHERE ${situacion ? "1=1" : 't.anulado_en IS NULL'} AND t.tipo_servicio_social = 'grupal'
) r LEFT JOIN docentes d ON d.id_docente = r.docente_id
LEFT JOIN periodos_academicos pa ON pa.id = r.periodo_academico_id`;

function validar(ok, campo) {
  if (!ok) throw Object.assign(new Error('Revisa el filtro de ' + campo + '.'), { status: 400 });
}

function fechaUtc(valor, fin) {
  validar(typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor), 'fecha');
  const fecha = new Date(valor + 'T00:00:00-05:00');
  validar(Number.isFinite(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor, 'fecha');
  if (fin) fecha.setUTCDate(fecha.getUTCDate() + 1);
  return fecha.toISOString().slice(0, 19).replace('T', ' ');
}

// Al iniciar la corrección se limpia la conformidad pero se mantiene la observación.
// Los envíos posteriores tienen prioridad sobre las observaciones anteriores.
const estadosPlan = ['sin_plan', 'pendiente', 'observado', 'aprobado'];
const clasificacion = `CASE
  WHEN t.conformidad_plan_social = 'aceptado' THEN 'aprobado'
  WHEN t.conformidad_plan_social = 'pendiente' THEN 'pendiente'
  WHEN t.conformidad_plan_social = 'rechazado' THEN 'observado'
  WHEN EXISTS (SELECT 1 FROM observaciones_trabajo_social o
    WHERE o.trabajo_id = t.id AND o.tipo = 'conformidad') THEN 'observado'
  ELSE 'sin_plan'
END`;

const situaciones = ['en_curso', 'culminado', 'no_continuo', 'anulado'];

async function estudiantes(q, planes = false, situacion = false, exportar = false) {
  const pagina = q.pagina ?? '1';
  validar(typeof pagina === 'string' && /^[1-9]\d{0,5}$/.test(pagina), 'página');
  const limite = 20;
  const params = { limite, offset: (Number(pagina) - 1) * limite };
  if (situacion) {
    const config = await Config.findByPk(1, { attributes: ['dias_sin_avance'] });
    params.dias = config?.dias_sin_avance ?? null;
    params.hoy = new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10);
  }
  const filtros = ["r.codigo <> ''"];
  if (q.periodo) {
    validar(typeof q.periodo === 'string' && /^[1-9]\d{0,9}$/.test(q.periodo) && !q.desde && !q.hasta, 'periodo');
    const periodo = await Periodo.findByPk(q.periodo);
    validar(periodo, 'periodo');
    params.periodo = periodo.id;
    filtros.push('r.periodo_academico_id = :periodo');
  }
  if (q.desde) {
    params.desde = fechaUtc(q.desde, false);
    filtros.push('r.registro >= :desde');
  }
  if (q.hasta) {
    params.fin = fechaUtc(q.hasta, true);
    validar(!params.desde || params.desde < params.fin, 'fechas');
    filtros.push('r.registro < :fin');
  }
  if (planes) {
    filtros.push("r.estado = 'aceptado'");
    if (q.plan) {
      validar(estadosPlan.includes(q.plan), 'estado del plan');
      params.plan = q.plan;
      filtros.push('r.plan = :plan');
    }
  }
  const opciones = {
    modalidad: ['individual', 'grupal'],
    rol: ['responsable', 'integrante'],
    ...(situacion && { situacion: situaciones }),
    ...(!planes && !situacion && { estado: ['aceptado', 'pendiente', 'rechazado'] }),
  };
  for (const [campo, lista] of Object.entries(opciones)) {
    if (!q[campo]) continue;
    validar(lista.includes(q[campo]), campo);
    filtros.push('r.' + campo + ' = :' + campo);
    params[campo] = q[campo];
  }
  if (q.buscar) {
    validar(typeof q.buscar === 'string' && q.buscar.length <= 100, 'estudiante');
    params.buscar = '%' + q.buscar.trim().replace(/[!_%]/g, '!$&') + '%';
    filtros.push("(r.codigo LIKE :buscar ESCAPE '!' OR r.nombre LIKE :buscar ESCAPE '!')");
  }
  const consultar = sql => db.query(sql, { replacements: params, type: QueryTypes.SELECT });
  const origen = () => ' FROM ' + participantes(planes, situacion) + ' WHERE ' + filtros.join(' AND ');
  const categorias = exportar ? [] : await consultar(`SELECT DISTINCT r.facultad, r.programa, r.docente_id, d.nombre_docente FROM ${participantes(false, situacion)} ${planes ? "WHERE r.estado = 'aceptado'" : ''} ORDER BY d.nombre_docente`);
  for (const campo of ['facultad', 'programa', 'docente_id']) {
    if (!q[campo]) continue;
    validar(typeof q[campo] === 'string' && q[campo].length <= 255, campo);
    if (campo === 'docente_id') validar(/^[1-9]\d{0,9}$/.test(q[campo]), 'docente');
    filtros.push('r.' + campo + ' = :' + campo);
    params[campo] = q[campo];
  }
  const listado = 'SELECT r.*, d.nombre_docente, pa.nombre AS periodo' + origen() +
    ' ORDER BY r.registro DESC, r.trabajo DESC, r.rol DESC, r.codigo';
  if (exportar) return { dias: params.dias, filas: await consultar(listado) };
  const indicadores = situacion ? situaciones.map(estado =>
    `COUNT(DISTINCT IF(r.situacion='${estado}', r.codigo, NULL)) AS ${estado}`
  ).join(', ') : planes ? estadosPlan.map(estado =>
    `COUNT(DISTINCT IF(r.plan='${estado}', r.codigo, NULL)) AS ${estado}`
  ).join(', ') : `
    COUNT(DISTINCT IF(r.modalidad='individual', r.codigo, NULL)) AS individuales,
    COUNT(DISTINCT IF(r.modalidad='grupal', r.codigo, NULL)) AS grupales,
    COUNT(DISTINCT IF(r.rol='responsable', r.codigo, NULL)) AS responsables,
    COUNT(DISTINCT IF(r.rol='integrante', r.codigo, NULL)) AS integrantes`;
  const [resumen] = await consultar(`SELECT COUNT(*) AS registros,
    COUNT(DISTINCT r.codigo) AS estudiantes, ${indicadores}` + origen());
  const filas = await consultar(listado + ' LIMIT :limite OFFSET :offset');
  return { dias: params.dias, resumen, categorias, filas, pagina: Number(pagina), limite };
}

module.exports = { estudiantes, validar, fechaUtc, participantes };
