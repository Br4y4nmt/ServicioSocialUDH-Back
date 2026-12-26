const multer = require('multer');
const servicio = require('./services/borradorPlan.service');

const cargar = multer({
  storage: multer.memoryStorage(),
  limits: { files: 1, fields: 1, fileSize: 10 * 1024 * 1024 },
}).single('anexo');

function recibir(req, res, next) {
  cargar(req, res, error => {
    if (!error) return next();
    if (error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: 'El convenio supera los 10 MB.' });
    return res.status(400).json({ message: 'No se pudo recibir el borrador. Revisa el tamaño y formato.' });
  });
}

const atender = accion => async (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  try {
    const resultado = await accion(req.params.trabajoId, req.user.id || req.user.id_usuario, req);
    if (Buffer.isBuffer(resultado)) return res.type('application/pdf').send(resultado);
    return res.json(resultado);
  } catch (error) {
    if ((error.status >= 400 && error.status < 500) || error.status === 503) return res.status(error.status).json({ message: error.message });
    console.error('Error de borrador', error.name, error.original?.code || error.code);
    return res.status(500).json({ message: 'No se pudo procesar el borrador. Intenta nuevamente.' });
  }
};

module.exports = {
  recibir,
  guardar: atender((id, usuario, req) => servicio.guardar(id, usuario, req.body.datos, req.file)),
  recuperar: atender((id, usuario) => servicio.recuperar(id, usuario)),
  original: atender((id, usuario) => servicio.original(id, usuario)),
  convenio: atender((id, usuario, req) => servicio.recuperar(id, usuario, req.params.version)),
};
