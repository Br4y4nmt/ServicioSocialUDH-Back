const { guardarPeriodo, regularizar } = require('./periodos');
const { estadisticas } = require('./estadisticas');
const { pendientes } = require('./pendientes');
const router = require('express').Router();
const auth = require('../../../middlewares/authMiddleware');
const verificarRol = require('../../../middlewares/verificarRol');
const Config = require('../../../models/SystemConfig');
const Periodo = require('../../../models/PeriodoAcademico');
const { estudiantes, validar, fechaUtc } = require('./estudiantes');

router.use(auth, verificarRol('gestor-udh'), (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});

router.get('/exportar/:reporte/:formato', require('./exportar'));

router.get('/estadisticas', async (req, res, next) => {
  try {
    res.json(await estadisticas(req.query));
  } catch (error) { next(error); }
});

router.get('/pendientes', async (req, res, next) => {
  try {
    res.json(await pendientes(req.query));
  } catch (error) { next(error); }
});

router.get('/estudiantes', async (req, res, next) => {
  try {
    res.json(await estudiantes(req.query));
  } catch (error) { next(error); }
});

router.get('/planes', async (req, res, next) => {
  try {
    res.json(await estudiantes(req.query, true));
  } catch (error) { next(error); }
});

router.put('/situacion/plazo', async (req, res, next) => {
  try {
    const dias = req.body?.dias;
    if (!Number.isInteger(dias) || dias < 1 || dias > 65535) {
      return res.status(400).json({ message: 'Indica un número entero de días entre 1 y 65535.' });
    }
    const config = await Config.findByPk(1, { attributes: ['id', 'dias_sin_avance'] });
    if (!config) return res.status(409).json({ message: 'Falta la configuración general del sistema.' });
    await config.update({ dias_sin_avance: dias, updated_at: new Date() });
    res.json({ dias });
  } catch (error) { next(error); }
});

router.get('/situacion', async (req, res, next) => {
  try {
    res.json(await estudiantes(req.query, false, true));
  } catch (error) { next(error); }
});

router.get('/periodos', async (req, res, next) => {
  try {
    res.json(await Periodo.findAll({ order: [['inicio', 'DESC'], ['id', 'DESC']] }));
  } catch (error) { next(error); }
});

async function guardar(req, res, next) {
  try {
    const { nombre, inicio, fin } = req.body || {};
    if (typeof nombre !== 'string' || !nombre.trim() || nombre.trim().length > 60) {
      return res.status(400).json({ message: 'Indica el nombre del periodo (máximo 60 caracteres).' });
    }
    if (fechaUtc(inicio, false) >= fechaUtc(fin, true)) {
      return res.status(400).json({ message: 'El inicio debe ser anterior o igual al fin del periodo.' });
    }
    const datos = { nombre: nombre.trim(), inicio, fin };
    if (req.params.id) validar(/^[1-9]\d{0,9}$/.test(req.params.id), 'periodo');
    const periodo = await guardarPeriodo(req.params.id, datos);
    res.status(req.params.id ? 200 : 201).json(periodo);
  } catch (error) { next(error); }
}

router.post('/periodos/regularizar', async (req, res, next) => {
  try {
    res.json(await regularizar());
  } catch (error) { next(error); }
});

router.post('/periodos', guardar);
router.put('/periodos/:id', guardar);

router.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if ([400, 404, 409].includes(error.status)) return res.status(error.status).json({ message: error.message });
  if (error.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({ message: 'Ya existe un periodo con ese nombre.' });
  }
  console.error('Reporte de estudiantes', error.original?.code || error.name);
  res.status(500).json({ message: 'No se pudo completar la operación del reporte.' });
});

module.exports = router;
