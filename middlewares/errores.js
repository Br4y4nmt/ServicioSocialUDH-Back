const { randomUUID } = require('node:crypto');
const { MulterError } = require('multer');

const mensajes = {
  400: 'Revisa los datos enviados.',
  401: 'Inicia sesión para continuar.',
  403: 'No tienes permiso para realizar esta operación.',
  404: 'No se encontró el recurso solicitado.',
  409: 'Los datos cambiaron. Actualiza la página y revisa el estado actual.',
  413: 'La solicitud supera el tamaño permitido.',
  415: 'El formato enviado no es compatible.',
  422: 'Revisa los datos y los archivos adjuntos.',
  429: 'Hay demasiadas solicitudes. Espera un momento antes de volver a intentarlo.',
  503: 'El servicio no está disponible temporalmente. Consulta el estado antes de reintentar.',
};

function mensajeGeneral(req, estado) {
  if (mensajes[estado]) return mensajes[estado];
  if (estado < 500) return 'No se pudo procesar la solicitud.';
  return ['GET', 'HEAD'].includes(req.method)
    ? 'No se pudo consultar la información. Inténtalo más tarde.'
    : 'No se pudo confirmar la operación. Revisa su estado antes de volver a intentarlo.';
}

// También cubre los controladores existentes que responden directamente sin llamar a next.
function respuestasApi(req, res, next) {
  const json = res.json.bind(res);
  const enviarEstado = res.sendStatus.bind(res);
  res.sendStatus = estado => estado >= 400 ? res.status(estado).json({}) : enviarEstado(estado);
  res.json = datos => {
    const estado = res.statusCode;
    if (estado < 400 || res.headersSent) return json(datos);

    const referencia = randomUUID();
    const general = mensajeGeneral(req, estado);
    const texto = typeof datos?.message === 'string' ? datos.message : datos?.error;
    // Los 503 explícitos incluyen instrucciones de recuperación para guardados inciertos.
    const permitirMensaje = estado < 500 || estado === 503;
    const message = permitirMensaje && typeof texto === 'string' && texto.trim() ? texto : general;
    const codigo = res.locals.codigoError || 'HTTP_' + estado;
    res.set('Cache-Control', 'no-store');
    if (estado >= 500) {
      console.error('Error SSU', { referencia, estado, codigo, metodo: req.method, ruta: req.route?.path });
    }
    // Conservar información de validación y compatibilidad con consumidores de "error".
    const extras = estado < 500 && datos && typeof datos === 'object' ? { ...datos } : {};
    delete extras.stack;
    delete extras.sql;
    return json({ ...extras, message, error: message, codigoError: codigo, referencia });
  };
  next();
}

function clasificar(error) {
  if (error.type === 'entity.parse.failed') return [400, 'JSON_INVALIDO', 'El contenido enviado no es un JSON válido.'];
  if (error.type === 'entity.too.large') return [413, 'SOLICITUD_GRANDE'];
  if (error instanceof MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') return [413, error.code, 'El archivo supera el tamaño permitido.'];
    return [400, error.code, 'Revisa la cantidad de archivos y los campos adjuntos.'];
  }
  if (error.name === 'SequelizeUniqueConstraintError') return [409, 'REGISTRO_DUPLICADO', 'Ya existe un registro con esos datos.'];
  if (error.name === 'SequelizeForeignKeyConstraintError') return [409, 'REGISTRO_VINCULADO', 'Revisa los registros relacionados antes de continuar.'];
  if (error.name === 'SequelizeValidationError') return [422, 'DATOS_INVALIDOS'];
  if (/^Sequelize(Connection|Host|AccessDenied)/.test(error.name) ||
      ['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ER_LOCK_WAIT_TIMEOUT', 'ER_LOCK_DEADLOCK'].includes(error.original?.code || error.code)) {
    return [503, 'SERVICIO_NO_DISPONIBLE'];
  }
  const estado = Number(error.status || error.statusCode);
  if (Number.isInteger(estado) && estado >= 400 && estado < 500) {
    return [estado, 'HTTP_' + estado, error.expose === true && !error.type && !(error instanceof URIError) ? error.message : undefined];
  }
  return estado === 503 ? [503, 'SERVICIO_NO_DISPONIBLE'] : [500, 'ERROR_INTERNO'];
}

function errorGlobal(error, req, res, next) {
  if (res.headersSent) return next(error);
  const [estado, codigo, texto] = clasificar(error);
  res.locals.codigoError = codigo;
  const message = texto || mensajeGeneral(req, estado);
  return res.status(estado).json({ message, error: message });
}

module.exports = { respuestasApi, errorGlobal };
