const Foto = require('../../../../models/EvidenciaActividad');
const Habilitacion = require('../../../../models/HabilitacionEvidencia');
const { entrega, correccion } = require('../utils/plazos');

async function historial(filas, transaction) {
  if (!filas.length) return [];
  return Habilitacion.findAll({
    where: { actividad_id: filas.map(f => f.id) },
    attributes: ['actividad_id', 'tipo_plazo', 'fecha_limite_anterior', 'fecha_habilitacion',
      'nueva_fecha_limite', 'numero_habilitacion', 'numero_omision'],
    order: [['numero_habilitacion', 'ASC']], transaction, raw: true,
  });
}

// Solo se encadenan ampliaciones del mismo vencimiento. Una nueva observación abre otro plazo.
function aplicar(fila, autorizaciones) {
  // Evita modificar dataValues de la instancia al calcular fechas de consulta.
  const item = { ...fila.get({ plain: true }) };
  const normal = entrega(item);
  const revision = correccion(item);
  for (const h of autorizaciones) {
    const plazo = h.tipo_plazo === 'correccion' ? revision : normal;
    if (!plazo.limite || +plazo.limite !== +new Date(h.fecha_limite_anterior)) continue;
    // Conservar el primer vencimiento aunque haya varias ampliaciones consecutivas.
    plazo.original ??= plazo.limite;
    plazo.numero = h.numero_habilitacion;
    plazo.inicio = new Date(h.fecha_habilitacion);
    plazo.limite = new Date(h.nueva_fecha_limite);
    plazo.excepcional = true;
  }
  item.entrega_desde = normal.inicio;
  item.entrega_hasta = normal.limite;
  if (revision.excepcional) {
    item.correccion_desde = revision.inicio;
    item.fecha_limite_reenvio_original = item.fecha_limite_reenvio;
    item.fecha_limite_reenvio = revision.limite;
  }
  const actual = item.fecha_observacion ? revision : normal;
  item.plazo_excepcional = Boolean(actual.excepcional);
  if (actual.excepcional) {
    item.ampliacion = {
      numero: actual.numero,
      tipo: item.fecha_observacion ? 'correccion' : 'entrega',
      limite_original: actual.original,
      desde: actual.inicio,
      hasta: actual.limite,
    };
  }
  return item;
}

async function plazosVigentes(filas, transaction, registros) {
  const grupos = new Map();
  for (const registro of registros ?? await historial(filas, transaction)) {
    const id = registro.actividad_id;
    if (!grupos.has(id)) grupos.set(id, []);
    grupos.get(id).push(registro);
  }
  const fotos = await Foto.porActividad(filas, transaction);
  return filas.map(f => ({
    ...aplicar(f, grupos.get(f.id) || []),
    // Alias de lectura para clientes que aún muestran una sola fotografía.
    evidencia: fotos.get(f.id)?.[0] ?? null,
    evidencias: fotos.get(f.id) || [],
  }));
}
module.exports = { historial, plazosVigentes };
