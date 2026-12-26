const router = require('express').Router();
const auth = require('../../../middlewares/authMiddleware');
const verificarRol = require('../../../middlewares/verificarRol');
const { consultar } = require('./historial');

router.use(auth, verificarRol('gestor-udh'), (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  return res.set('Allow', 'GET, HEAD, OPTIONS').status(405).json({
    message: 'El historial administrativo es de solo lectura.',
  });
});

router.get('/', async (req, res) => {
  try {
    res.json(await consultar(req.query));
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message });
    console.error('Error al consultar la auditoría SSU:', error.name, error.original?.code);
    res.status(500).json({ message: 'No se pudo consultar el historial administrativo.' });
  }
});

module.exports = router;
