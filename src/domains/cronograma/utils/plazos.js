const { obtenerFechaCalendario, sumarDiasCalendario, crearFechaPeru } = require('./fechas.util');

// Los cronogramas anteriores a la migración tienen una política fija.
const anteriores = Object.freeze({ dias_anticipacion: 5, dias_entrega: 10, dias_correccion: 2 });
const formatoLima = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Lima' });
const diaPeru = fecha => formatoLima.format(fecha);
const campos = Object.keys(anteriores);
const extraer = datos => Object.fromEntries(campos.map(c => [c, datos[c]]));
function validar(datos) {
  return campos.every(c => Number.isInteger(datos?.[c]) &&
    datos[c] >= (c === 'dias_correccion' ? 1 : 0) && datos[c] <= 65535);
}
function politica(actividad) {
  const valores = actividad.plazos_evidencia ?? anteriores;
  if (!validar(valores)) throw new Error('Configuración de plazos inválida');
  return extraer(valores);
}

function entrega(actividad) {
  if (actividad.entrega_desde instanceof Date && actividad.entrega_hasta instanceof Date) {
    return { inicio: actividad.entrega_desde, limite: actividad.entrega_hasta };
  }
  const fin = obtenerFechaCalendario(actividad.fecha_fin_primero);
  if (!fin) return { inicio: null, limite: null };
  const { dias_anticipacion, dias_entrega } = politica(actividad);
  const anticipada = sumarDiasCalendario(fin, -dias_anticipacion);
  const primera = obtenerFechaCalendario(actividad.fecha);
  const desde = primera && primera > anticipada ? primera : anticipada;
  return {
    inicio: crearFechaPeru(desde),
    limite: crearFechaPeru(sumarDiasCalendario(fin, dias_entrega), 23, 59, 59, 999),
  };
}

function vencimientoCorreccion(actividad, observada) {
  return new Date(observada.getTime() + politica(actividad).dias_correccion * 86400000);
}

// Los instantes de observación y reenvío se guardan en UTC. El día del envío es de Lima.
function correccion(actividad) {
  const inicio = actividad.correccion_desde ?? (actividad.fecha_observacion && new Date(actividad.fecha_observacion));
  const limite = actividad.fecha_limite_reenvio && new Date(actividad.fecha_limite_reenvio);
  if (!inicio || !limite || !Number.isFinite(inicio.getTime()) ||
      !Number.isFinite(limite.getTime()) || limite < inicio) return { inicio: null, limite: null };
  return { inicio, limite };
}

function plazoActual(item, ahora = new Date()) {
  const reenvio = item.estado === 'observado' || Boolean(item.evidencia && item.fecha_limite_reenvio && item.fecha_observacion);
  const { inicio, limite } = reenvio ? correccion(item) : entrega(item);
  let estado = 'sin_fecha';
  if (inicio && limite) {
    if (item.evidencia && item.estado !== 'observado') {
      const envio = obtenerFechaCalendario(item.fecha_fin);
      if (envio) estado = envio <= diaPeru(limite) ? 'a_tiempo' : 'vencido';
    } else {
      estado = ahora < inicio ? 'aun_no_habilitado' : ahora > limite ? 'vencido' : 'a_tiempo';
    }
  }
  return { inicio, limite, tipo: reenvio ? 'reenvio' : 'normal', estado };
}

module.exports = { correccion, plazoActual, diaPeru, campos, extraer, validar, politica, entrega, vencimientoCorreccion };
