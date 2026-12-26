const router = require('express').Router();
const multer = require('multer');
const auth = require('../../../middlewares/authMiddleware');
const verificarRol = require('../../../middlewares/verificarRol');
const servicio = require('./service');
const { maxBytes } = require('../documentos/autorizacionPdf');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: maxBytes + 1, files: 1, fields: 10 } });

router.use(auth, verificarRol('gestor-udh'), (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});

const atender = fn => async (req, res, next) => {
  try { await fn(req, res); } catch (err) { next(err); }
};
router.get('/', atender(async (req, res) => res.json(await servicio.historial())));
const plazo = require('../plan/services/plazoExcepcional');
router.get('/plazo/:codigo', atender(async (req, res) => res.json(await plazo.consultar(req.params.codigo))));
router.post('/plazo', atender(async (req, res) => {
  res.status(201).json(await plazo.autorizar(req.body, req.user.id));
}));
router.get('/catalogo', atender(async (req, res) => res.json(await servicio.catalogo())));
router.get('/estudiante/:codigo', atender(async (req, res) => res.json(await servicio.consultar(req.params.codigo))));
router.post('/', upload.single('documento'), atender(async (req, res) => {
  res.status(201).json(await servicio.registrar(req.body, req.file, req.user.id));
}));
router.get('/:id/documento', atender(async (req, res) => {
  const ruta = await servicio.documento(req.params.id);
  res.set('X-Content-Type-Options', 'nosniff');
  res.download(ruta, 'autorizacion-' + req.params.id + '.pdf');
}));

router.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof multer.MulterError) return res.status(400).json({ message: 'Adjunta un solo PDF de hasta 5 MB.' });
  if (err.original?.code === 'ER_NO_SUCH_TABLE' && req.path.startsWith('/plazo')) {
    return res.status(503).json({ message: 'Revisa la instalación de las tablas de autorizaciones de dos meses.' });
  }
  if (err.original?.code === 'ER_NO_SUCH_TABLE') {
    return res.status(503).json({ message: 'Falta instalar la tabla de registros excepcionales. Ejecuta el script SQL del módulo.' });
  }
  const estado = err.status || err.statusCode;
  if ((estado >= 400 && estado < 500) || estado === 503) return res.status(estado).json({ message: estado === 404 ? 'Documento no encontrado.' : err.message });
  console.error('Error en registro excepcional', err.name, err.original?.code);
  res.status(500).json({ message: 'No se pudo completar la operación.' });
});
module.exports = router;
