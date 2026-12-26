const { QueryTypes } = require('sequelize');
const db = require('../../../config/database');

const tipos = {
  retiro_integrante: 'Retiro de integrante',
  anulacion_registro: 'Anulación de registro',
  cambio_institucion: 'Cambio de institución receptora',
  modificacion_fechas: 'Modificación de fechas',
  regularizacion_documento: 'Regularización de documentos',
  cambio_docente_supervisor: 'Cambio de docente supervisor',
};

function invalido(campo) {
  throw Object.assign(new Error('Valor inválido para ' + campo + '.'), { status: 400 });
}

function entero(valor, campo, maximo = 2147483647) {
  if (typeof valor !== 'string' || !/^[1-9]\d*$/.test(valor) || Number(valor) > maximo) invalido(campo);
  return Number(valor);
}

function medianoche(valor) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) invalido('fecha');
  const fecha = new Date(valor + 'T00:00:00-05:00');
  if (!Number.isFinite(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor) invalido('fecha');
  return fecha;
}

// El expediente anulado sigue formando parte de la auditoría. Las referencias
// históricas se conservan incluso si ya no existe la cuenta o el expediente.
const origen = `FROM procedimientos_ssu p
  LEFT JOIN usuario u ON u.id_usuario = p.gestor_id
  LEFT JOIN trabajo_social_seleccionado t ON t.id = p.trabajo_social_id
  LEFT JOIN estudiantes e ON e.id_estudiante = (
    SELECT MIN(s.id_estudiante) FROM estudiantes s WHERE s.id_usuario = t.usuario_id
  )`;

function presentar(fila) {
  const detalle = typeof fila.detalle === 'string' ? JSON.parse(fila.detalle) : fila.detalle;
  const afectado = ['retiro_integrante', 'regularizacion_documento'].includes(fila.tipo);
  const anulado = fila.tipo === 'anulacion_registro';
  return {
    ...fila, detalle, procedimiento: tipos[fila.tipo] || fila.tipo,
    gestor: fila.gestor || 'Usuario #' + fila.gestor_id,
    nombre: (afectado ? detalle.nombre : anulado && detalle.responsable) || fila.responsable,
    codigo: (afectado || anulado ? detalle.codigo : null) || fila.codigo_responsable,
  };
}

async function consultar(q) {
  const pagina = entero(q.pagina ?? '1', 'página', 100000);
  const limite = entero(q.limite ?? '10', 'límite', 100);
  const condiciones = [];
  const params = { limite, offset: (pagina - 1) * limite };
  if (q.tipo) {
    if (typeof q.tipo !== 'string' || !Object.hasOwn(tipos, q.tipo)) invalido('procedimiento');
    condiciones.push('p.tipo = :tipo');
    params.tipo = q.tipo;
  }
  if (q.gestor) {
    params.gestor = entero(q.gestor, 'gestor');
    condiciones.push('p.gestor_id = :gestor');
  }
  if (q.trabajo) {
    params.trabajo = entero(q.trabajo, 'trabajo');
    condiciones.push('p.trabajo_social_id = :trabajo');
  }
  if (q.desde) {
    params.desde = medianoche(q.desde);
    condiciones.push('p.fecha >= :desde');
  }
  if (q.hasta) {
    const fin = medianoche(q.hasta);
    if (params.desde > fin) invalido('rango de fechas');
    params.fin = new Date(fin.getTime() + 86400000);
    condiciones.push('p.fecha < :fin');
  }
  if (q.buscar) {
    if (typeof q.buscar !== 'string' || q.buscar.length > 100) invalido('búsqueda');
    params.buscar = '%' + q.buscar.trim().replace(/[!%_]/g, '!$&') + '%';
    condiciones.push(`(e.nombre_estudiante LIKE :buscar ESCAPE '!' OR e.codigo LIKE :buscar ESCAPE '!'
      OR u.email LIKE :buscar ESCAPE '!'
      OR JSON_SEARCH(p.detalle, 'one', :buscar, '!', '$.nombre', '$.codigo',
        '$.codigo_responsable', '$.integrantes[*].codigo', '$.integrantes[*].nombre_completo') IS NOT NULL
      OR (p.tipo IN ('anulacion_registro', 'retiro_integrante')
        AND JSON_SEARCH(p.detalle, 'one', :buscar, '!', '$.responsable') IS NOT NULL))`);
  }
  // Los DATETIME de Sequelize se almacenan en UTC. Evitar conversiones
  // implícitas de los parámetros según la zona horaria del servidor.
  for (const campo of ['desde', 'fin']) {
    if (params[campo]) params[campo] = params[campo].toISOString().slice(0, 19).replace('T', ' ');
  }
  const filtro = condiciones.length ? ' WHERE ' + condiciones.join(' AND ') : '';
  const opciones = { replacements: params, type: QueryTypes.SELECT };
  const [{ total }] = await db.query('SELECT COUNT(*) AS total ' + origen + filtro, opciones);
  const filas = await db.query(`SELECT p.id, p.tipo, p.trabajo_social_id AS trabajo,
    p.gestor_id, u.email AS gestor, p.fecha, p.motivo, p.autorizacion, p.detalle,
    e.nombre_estudiante AS responsable, e.codigo AS codigo_responsable,
    t.anulado_en
    ${origen}${filtro} ORDER BY p.fecha DESC, p.id DESC LIMIT :limite OFFSET :offset`, opciones);
  return { pagina, limite, total: Number(total), paginas: Math.ceil(total / limite),
    tipos, registros: filas.map(presentar) };
}

module.exports = { consultar };
