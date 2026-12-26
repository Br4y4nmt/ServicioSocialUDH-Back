const { QueryTypes } = require('sequelize');
const db = require('../../../config/database');
const Periodo = require('../../../models/PeriodoAcademico');
const { validar } = require('./estudiantes');

const vacio = { trabajos: 0, estudiantes: 0, individuales: 0, grupales: 0 };

async function estadisticas(q) {
  const params = {};
  const filtros = ['t.anulado_en IS NULL'];
  if (q.periodo) {
    validar(typeof q.periodo === 'string' && /^[1-9]\d{0,9}$/.test(q.periodo), 'periodo');
    const periodo = await Periodo.findByPk(q.periodo);
    validar(periodo, 'periodo');
    params.periodo = periodo.id;
    filtros.push('t.periodo_academico_id = :periodo');
  }
  if (q.estado) {
    validar(['aceptado', 'pendiente', 'rechazado'].includes(q.estado), 'estado');
    params.estado = q.estado;
    filtros.push('t.estado_plan_labor_social = :estado');
  }

  // ROLLUP calcula estudiantes únicos para cada actividad, línea y total general.
  // Sumar los conteos parciales duplicaría a quien tenga más de una solicitud.
  const filas = await db.query(`SELECT t.linea_accion_id AS linea, t.labor_social_id AS actividad,
      COUNT(DISTINCT t.id) AS trabajos,
      COUNT(DISTINCT NULLIF(TRIM(p.codigo), '')) AS estudiantes,
      COUNT(DISTINCT IF(t.tipo_servicio_social='individual', t.id, NULL)) AS individuales,
      COUNT(DISTINCT IF(t.tipo_servicio_social='grupal', t.id, NULL)) AS grupales
    FROM trabajo_social_seleccionado t
    LEFT JOIN (
      SELECT s.id AS trabajo, e.codigo FROM trabajo_social_seleccionado s
        JOIN estudiantes e ON e.id_usuario = s.usuario_id
      UNION ALL
      SELECT i.trabajo_social_id, e.codigo FROM integrantes_grupo i
        JOIN estudiantes e ON e.id_estudiante = i.estudiante_id
        JOIN trabajo_social_seleccionado g ON g.id = i.trabajo_social_id AND g.tipo_servicio_social='grupal'
    ) p ON p.trabajo = t.id
    WHERE ${filtros.join(' AND ')}
    GROUP BY t.linea_accion_id, t.labor_social_id WITH ROLLUP`,
    { type: QueryTypes.SELECT, replacements: params });

  const catalogo = await db.query(`SELECT l.id_linea, l.nombre_linea, a.id_labores, a.nombre_labores
    FROM linea_de_accion l LEFT JOIN labores_sociales a ON a.linea_accion_id = l.id_linea`,
    { type: QueryTypes.SELECT });
  const lineas = new Map();
  const actividades = new Map();
  const nombres = new Map();
  for (const c of catalogo) {
    lineas.set(c.id_linea, { id: c.id_linea, nombre: c.nombre_linea, ...vacio });
    if (c.id_labores == null) continue;
    nombres.set(c.id_labores, c.nombre_labores);
    actividades.set(c.id_linea + '-' + c.id_labores, {
      id: c.id_labores, nombre: c.nombre_labores, linea: c.id_linea, ...vacio,
    });
  }
  let total = vacio;
  for (const { linea, actividad, ...valores } of filas) {
    const conteos = Object.fromEntries(Object.entries(valores).map(([k, v]) => [k, Number(v)]));
    if (linea == null) total = conteos;
    else if (actividad == null) {
      lineas.set(linea, { id: linea, nombre: lineas.get(linea)?.nombre || 'Línea #' + linea, ...conteos });
    } else {
      actividades.set(linea + '-' + actividad, {
        id: actividad, nombre: nombres.get(actividad) || 'Actividad #' + actividad, linea, ...conteos,
      });
    }
  }
  const ordenar = (a, b) => b.trabajos - a.trabajos || a.nombre.localeCompare(b.nombre, 'es');
  return { total, lineas: [...lineas.values()].sort(ordenar), actividades: [...actividades.values()].sort(ordenar) };
}

module.exports = { estadisticas };
