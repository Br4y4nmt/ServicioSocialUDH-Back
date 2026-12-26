const MAX_PALABRAS = 40;
const MIN_HORAS = 96;
// Sumar centésimas enteras evita errores al llegar al mínimo con horas fraccionarias.
function centesimas(valor) {
  if (typeof valor !== 'string' && typeof valor !== 'number') return 0;
  const texto = String(valor).trim();
  if (!/^\d{1,6}(?:\.\d{1,2})?$/.test(texto)) return 0;
  return Math.round(Number(texto) * 100);
}
const MAX_DIAS = 30;
const periodos = { '4 MESES': 4, '5 MESES': 5, '6 MESES': 6 };
const DOS_MESES = '2 MESES';
const periodosPermitidos = autorizado => autorizado === true ? { [DOS_MESES]: 2, ...periodos } : periodos;
const campos = {
  nombreInstitucion: [1, 'Institución o comunidad receptora'],
  nombreResponsable: [1, 'Responsable institucional o beneficiario'],
  periodoEstimado: [1, 'Periodo estimado'],
  fechaPresentacion: [1, 'Fecha de presentación'],
  introduccion: [2, 'Introducción'],
  justificacion: [2, 'Justificación'],
  objetivoGeneral: [2, 'Objetivo general'],
  objetivosEspecificos: [2, 'Objetivos específicos'],
  nombreEntidad: [3, 'Nombre de la entidad'],
  misionVision: [3, 'Misión y visión'],
  areasIntervencion: [3, 'Áreas de intervención'],
  ubicacionPoblacion: [3, 'Ubicación y población'],
  areaInfluencia: [5, 'Área de influencia'],
  metodologiaIntervencion: [5, 'Metodología de intervención'],
  recursosRequeridos: [5, 'Recursos requeridos'],
  resultadosEsperados: [5, 'Resultados esperados'],
};

const limpiarTexto = valor => typeof valor === 'string' ? valor.trim() : '';
const contarPalabras = texto => limpiarTexto(texto).match(/\S+/g)?.length || 0;

function hoyLima() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Lima' }).format(new Date());
}

function fechaValida(valor) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const fecha = new Date(valor);
  return Number.isFinite(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

// Las fechas ISO sin hora se interpretan en UTC. Se incluyen ambos días del intervalo.
const duracion = fila => (Date.parse(fila.fechaFin) - Date.parse(fila.fecha)) / 86400000 + 1;

function normalizarActividad(item) {
  return {
    actividad: limpiarTexto(item?.actividad),
    justificacion: limpiarTexto(item?.justificacion),
    horas: typeof item?.horas === 'number' ? String(item.horas) : limpiarTexto(item?.horas),
    resultados: limpiarTexto(item?.resultados),
    fecha: limpiarTexto(item?.fecha),
    fechaFin: limpiarTexto(item?.fechaFin ?? item?.fecha_fin_primero ?? item?.fecha_fin),
  };
}

// Capacidad física del intervalo, independiente de la jornada académica.
const HORAS_POR_DIA = 24;
function limiteHoras(dias, horas) {
  if (!Number.isInteger(dias) || dias < 1 || dias > MAX_DIAS) return {};
  const maximo = dias * HORAS_POR_DIA;
  const excede = centesimas(horas) > maximo * 100;
  const error = excede ? 'En ' + dias + (dias === 1 ? ' día' : ' días') +
    ' no caben ' + horas + ' h. El máximo es ' + maximo + ' h. Amplía el intervalo o revisa las horas.' : null;
  return { maximo, error };
}

function validarActividad(fila, hoy = hoyLima()) {
  for (const [campo, nombre] of [['actividad', 'la actividad'], ['justificacion', 'la justificación']]) {
    if (!limpiarTexto(fila[campo])) return 'Completa ' + nombre + '.';
    if (contarPalabras(fila[campo]) > MAX_PALABRAS) return 'Reduce ' + nombre + ' a un máximo de ' + MAX_PALABRAS + ' palabras.';
  }
  if (!limpiarTexto(fila.resultados)) return 'Completa los resultados esperados.';
  const error = validarIntervalo(fila, hoy);
  if (error) return error;
  if (!centesimas(fila.horas)) return 'Ingresa horas programadas mayores que cero con hasta dos decimales.';
  return limiteHoras(duracion(fila), fila.horas).error;
}

function validarIntervalo(fila, hoy) {
  if (!fechaValida(fila.fecha) || !fechaValida(fila.fechaFin)) return 'Ingresa fechas válidas de inicio y fin.';
  if (hoy && (fila.fecha < hoy || fila.fechaFin < hoy)) return 'Las fechas no pueden ser anteriores a hoy.';
  if (fila.fechaFin < fila.fecha) return 'La fecha final no puede ser anterior al inicio.';
  if (duracion(fila) > MAX_DIAS) return 'Cada actividad puede durar como máximo ' + MAX_DIAS + ' días.';
  return null;
}

function seSuperponen(a, b) {
  return a.fecha <= b.fechaFin && b.fecha <= a.fechaFin;
}

function desplazar(fecha, dias) {
  return new Date(Date.parse(fecha) + dias * 86400000).toISOString().slice(0, 10);
}

// El inicio cuenta como día uno. Si falta el día equivalente, cerrar al final del mes.
function finCalendario(inicio, meses) {
  const [anio, mes, dia] = inicio.split('-').map(Number);
  const destino = mes - 1 + meses;
  const ultimo = new Date(Date.UTC(anio, destino + 1, 0)).getUTCDate();
  return new Date(Date.UTC(anio, destino, Math.min(dia - 1, ultimo))).toISOString().slice(0, 10);
}

const avisoLimite = (limite, meses = 6) => 'El servicio no puede superar ' + meses + ' meses. Fecha límite: ' +
  limite.split('-').reverse().join('/') + '.';

// Solo la fila editada se valida aquí. El envío vuelve a comprobar el conjunto.
function revisarRango(fila, filas, indice, hoy, plazo = 6) {
  let maximo = fechaValida(fila.fecha) ? desplazar(fila.fecha, MAX_DIAS - 1) : undefined;
  let error = validarIntervalo(fila, hoy);
  for (const [i, otra] of filas.entries()) {
    if (i === indice || !fechaValida(otra.fecha) || !fechaValida(otra.fechaFin)) continue;
    if (maximo && otra.fecha > fila.fecha && otra.fecha <= maximo) {
      maximo = desplazar(otra.fecha, -1);
    }
    if (!error && seSuperponen(fila, otra)) {
      error = 'Las fechas se superponen con la actividad ' + (i + 1) + ' (' +
        otra.fecha + ' al ' + otra.fechaFin + '). Cada día solo puede contarse una vez.';
    }
  }
  if (fechaValida(fila.fecha)) {
    const otras = filas.filter((otra, i) => i !== indice && fechaValida(otra.fecha));
    const inicio = otras.reduce((min, otra) => otra.fecha < min ? otra.fecha : min, fila.fecha);
    const limite = finCalendario(inicio, plazo);
    if (limite < maximo) maximo = limite;
    if (!error && (fila.fechaFin > limite || (inicio === fila.fecha &&
        otras.some(otra => fechaValida(otra.fechaFin) && otra.fechaFin > limite)))) {
      error = avisoLimite(limite, plazo);
    }
  }
  return { maximo, error };
}

function rangoGestion(filas, id, fin) {
  const indice = filas.findIndex(fila => fila.id === id);
  if (indice < 0) return { error: 'Actividad no encontrada.' };
  const meses = periodosPermitidos(true)[filas[indice].periodoEstimado] || 4;
  const intervalos = filas.map(item => ({
    fecha: item.fecha,
    fechaFin: item.fecha_fin_primero?.slice(0, 10),
  }));
  const fila = { fecha: intervalos[indice].fecha, fechaFin: fin };
  const rango = revisarRango(fila, intervalos, indice, null, meses === 2 ? 2 : 6);
  const horas = filas[indice].horas;
  if (!rango.error && horas != null) rango.error = limiteHoras(duracion(fila), horas).error;
  if (centesimas(horas) && fechaValida(fila.fecha)) {
    const diasMinimos = Math.ceil(centesimas(horas) / (HORAS_POR_DIA * 100));
    rango.minimo = desplazar(fila.fecha, diasMinimos - 1);
  }
  if (!rango.error && intervalos.every(item => fechaValida(item.fecha) && fechaValida(item.fechaFin))) {
    const inicio = intervalos.map(item => item.fecha).sort()[0];
    const minimo = duracion({ fecha: inicio, fechaFin: finCalendario(inicio, meses) });
    const previo = intervalos.reduce((suma, item) => suma + duracion(item), 0);
    if (previo >= minimo && previo - duracion(intervalos[indice]) + duracion(fila) < minimo) {
      rango.error = 'El cambio dejaría el servicio por debajo de los ' + meses + ' meses mínimos.';
    }
  }
  return { ...rango, dias: duracion(fila) };
}

function resumenCronograma(filas, periodo, hoy) {
  const ordenadas = [];
  let total = 0;
  let sumaHoras = 0;
  for (const [indice, fila] of filas.entries()) {
    const error = validarActividad(fila, hoy);
    if (error) return { error: 'Actividad ' + (indice + 1) + '. ' + error };
    ordenadas.push({ ...fila, numero: indice + 1 });
    total += duracion(fila);
    sumaHoras += centesimas(fila.horas);
  }
  ordenadas.sort((a, b) => a.fecha.localeCompare(b.fecha));
  for (let i = 1; i < ordenadas.length; i++) {
    const previa = ordenadas[i - 1];
    const actual = ordenadas[i];
    if (seSuperponen(actual, previa)) return { error: 'Las actividades ' + previa.numero + ' y ' + actual.numero + ' se superponen. Revisa sus fechas.' };
  }
  const inicio = ordenadas[0]?.fecha;
  const meses = periodosPermitidos(true)[periodo];
  const plazo = meses === 2 ? 2 : 6;
  const limite = inicio && finCalendario(inicio, plazo);
  if (inicio && ordenadas[ordenadas.length - 1].fechaFin > limite) return { error: avisoLimite(limite, plazo) };
  const objetivo = inicio && Number.isInteger(meses) ? finCalendario(inicio, meses) : null;
  const minimo = objetivo ? duracion({ fecha: inicio, fechaFin: objetivo }) : null;
  return { inicio, objetivo, limite, total, minimo, horas: sumaHoras / 100, horasPendientes: Math.max(0, MIN_HORAS * 100 - sumaHoras) / 100,
    faltan: minimo ? Math.max(0, minimo - total) : null };
}

function validarCronograma(filas, periodo, hoy, parcial = false, autorizado = false) {
  if (periodo === DOS_MESES && autorizado !== true) return 'El plazo de dos meses requiere autorización de SSU.';
  if (!filas.length) return 'Agrega al menos una actividad al cronograma.';
  const { total, minimo, horas, horasPendientes, error } = resumenCronograma(filas, periodo, hoy);
  if (error) return error;
  if (!parcial && !minimo) return 'Selecciona un periodo de 4, 5 o 6 meses.';
  if (!parcial && total < minimo) return 'Registraste ' + total + ' de ' + minimo + ' días. Faltan ' + (minimo - total) + ' días.';
  if (!parcial && horasPendientes) return 'Programaste ' + horas + ' de ' + MIN_HORAS + ' horas. Pendientes: ' + horasPendientes + ' h.';
  return null;
}

function validarPlan(datos, filas, hoy = hoyLima(), autorizado = false) {
  const errores = [];
  for (const [campo, [paso, nombre]] of Object.entries(campos)) {
    const valor = limpiarTexto(datos[campo]);
    if (!valor) errores.push({ paso, campo, mensaje: 'Campo obligatorio — ' + nombre + '.' });
    else if (campo === 'fechaPresentacion' && (!fechaValida(valor) || valor < hoy)) {
      errores.push({ paso, campo, mensaje: 'Selecciona una fecha de presentación válida desde hoy.' });
    } else if (campo === 'periodoEstimado' && !Object.prototype.hasOwnProperty.call(periodosPermitidos(autorizado), valor)) {
      errores.push({ paso, campo, mensaje: 'Selecciona un periodo de 4, 5 o 6 meses.' });
    }
  }
  const mensaje = validarCronograma(filas, datos.periodoEstimado, hoy, false, autorizado);
  if (mensaje) errores.push({ paso: 4, campo: 'actividades', mensaje });
  return errores.sort((a, b) => a.paso - b.paso);
}

module.exports = { DOS_MESES, periodosPermitidos, fechaValida, desplazar, limiteHoras, finCalendario, MIN_HORAS, resumenCronograma, revisarRango, rangoGestion, duracion, MAX_DIAS, validarActividad, campos, periodos, MAX_PALABRAS, limpiarTexto, contarPalabras, hoyLima, normalizarActividad, validarCronograma, validarPlan };
