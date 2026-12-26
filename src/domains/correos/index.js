const nodemailer = require('nodemailer');
const Usuario = require('../../../models/Usuario');
const { candidatos } = require('./avisos');
const registro = require('./registro');

function plazosAvisos(env) {
  const numero = (clave, porDefecto, max) => {
    const n = Number(env[clave] ?? porDefecto);
    if (!Number.isInteger(n) || n < 1 || n > max) throw new Error('Valor incorrecto en ' + clave);
    return n;
  };

  return {

    minutos: numero('SSU_CORREOS_INTERVALO_MIN', 10, 1440),
    diasActividad: numero('SSU_CORREOS_DIAS_ACTIVIDAD', 3, 365),
    horasCorreccion: numero('SSU_CORREOS_HORAS_CORRECCION', 24, 8760),
  };
}

function configuracion(env) {
  if (!env.EMAIL_USER || !env.EMAIL_PASS) throw new Error('Configura EMAIL_USER y EMAIL_PASS');
  return { ...plazosAvisos(env), remitente: env.EMAIL_USER };
}

function mensaje(filas) {
  const observadas = new Set(filas.filter(f => f.tipo === 'observacion').map(f => f.actividad));
  const lineas = filas.filter(f => f.tipo !== 'correccion' || !observadas.has(f.actividad));
  const cantidades = new Map();
  for (const fila of lineas) cantidades.set(fila.texto, (cantidades.get(fila.texto) || 0) + 1);
  return ['Hola,', '', 'Tienes avisos del Servicio Social Universitario:', '',
    ...Array.from(cantidades, ([texto, n]) => '• ' + texto + (n > 1 ? ' (' + n + ' estudiantes)' : '')), '',
    'Ingresa al portal institucional de SSU para consultar los detalles.',
    'Si ya atendiste una solicitud, puedes ignorar ese aviso.'].join('\n');
}

async function procesar(config, transporte) {
  const lista = await registro.disponibles(await candidatos(config));
  const grupos = new Map();
  for (const aviso of lista) {
    if (!grupos.has(aviso.usuario)) grupos.set(aviso.usuario, []);
    grupos.get(aviso.usuario).push(aviso);
  }
  for (const [id, avisos] of grupos) {
    const usuario = await Usuario.findByPk(id, { attributes: ['email'] });
    const email = usuario?.email?.trim();
    if (!email || !/^[^\s<>,;@]+@[^\s<>,;@]+\.[^\s<>,;@]+$/.test(email)) {
      console.warn('SSU: destinatario sin correo válido', id);
      continue;
    }
    for (let i = 0; i < avisos.length; i += 50) {
      const { reserva, filas } = await registro.reservar(avisos.slice(i, i + 50));
      if (!filas.length || !await registro.iniciarEnvio(reserva, filas.length)) continue;
      let fallo;
      try {
        const respuesta = await transporte.sendMail({
          from: { name: 'Portal SSU', address: config.remitente }, to: { address: email },
          subject: 'Servicio Social Universitario · Avisos pendientes', text: mensaje(filas),
        });
        if (!respuesta.accepted?.length) fallo = 'RECHAZADO';
      } catch (error) {
        const rechazado = error.responseCode >= 400 || ['EAUTH', 'EDNS', 'ECONNECTION', 'EENVELOPE'].includes(error.code);
        fallo = rechazado ? String(error.code || 'SMTP').slice(0, 60) : 'INCIERTO';
      }
      await registro.finalizar(reserva, fallo);
      if (fallo === 'INCIERTO') console.error('SSU: entrega de correo sin confirmar', id);
      else if (fallo) console.error('SSU: envío pendiente de reintento', fallo);
      if (fallo === 'EAUTH') return;
    }
  }
}

function iniciarCorreos() {
  async function revisarInterrupciones() {
    try {
      await require('../../../config/database').query(`UPDATE contactos SET estado_correo='incierto'
        WHERE estado_correo='enviando' AND fecha_registro <= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 10 MINUTE)`);
      await registro.recuperarInterrumpidos();
    } catch (e) {
      console.error('SSU: error al revisar correos interrumpidos', e.original?.code || e.name);
    } finally {
      setTimeout(revisarInterrupciones, 600000).unref();
    }
  }
  revisarInterrupciones();
  if (process.env.SSU_CORREOS_ACTIVOS !== 'true') return;
  let config;
  try { config = configuracion(process.env); }
  catch (error) { console.error('SSU: avisos desactivados.', error.message); return; }
  const transporte = nodemailer.createTransport({
    service: 'gmail', auth: { user: config.remitente, pass: process.env.EMAIL_PASS },
    connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 45000,
  });
  async function ciclo() {
    try { await procesar(config, transporte); }
    catch (error) { console.error('SSU: no se completó la revisión de avisos', error.original?.code || error.name); }
    finally { setTimeout(ciclo, config.minutos * 60000).unref(); }
  }
  ciclo();
}

module.exports = { iniciarCorreos, procesar, configuracion, plazosAvisos };
