const router = require('express').Router();
const multer = require('multer');
const auth = require('../../../middlewares/authMiddleware');
const verificarRol = require('../../../middlewares/verificarRol');
const servicio = require('./services/habilitacionExcepcional.service');

const { maxBytes } = require('./utils/autorizacionEvidencia');
const pdf = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxBytes + 1, files: 1, fields: 10 },
}).single('documento');

router.use(auth, verificarRol('gestor-udh'), (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});

router.get('/trabajo/:trabajoId/historial', async (req, res, next) => {
  try {
    res.json(await servicio.historialTrabajo(req.params.trabajoId, req.user));
  } catch (error) { next(error); }
});

// Este identificador corresponde a la habilitación, no a la actividad.
router.get('/:habilitacionId/documento', async (req, res, next) => {
  try {
    const { nombre, contenido } = await servicio.documento(req.params.habilitacionId, req.user);
    const modo = req.query.descargar === '1' ? 'attachment' : 'inline';
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': modo + '; filename="' + nombre + '"',
      'X-Content-Type-Options': 'nosniff',
    });
    res.send(contenido);
  } catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    res.json(await servicio.consultar(req.params.id, req.user));
  } catch (error) { next(error); }
});

router.post('/:id', pdf, async (req, res, next) => {
  try {
    res.status(201).json(await servicio.autorizar(req.params.id, req.user, req.body, req.file));
  } catch (error) { next(error); }
});

router.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof multer.MulterError) {
    return res.status(400).json({ message: 'Adjunta un solo PDF de hasta 5 MB en el campo documento.' });
  }
  if (error.statusCode) return res.status(error.statusCode).json({ message: error.message });
  console.error('Error en habilitación excepcional', error.name, error.original?.code);
  return res.status(500).json({ message: 'No se pudo procesar la habilitación excepcional.' });
});

module.exports = router;
