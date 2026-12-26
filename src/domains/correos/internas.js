const router = require('express').Router();
const { Op } = require('sequelize');
const auth = require('../../../middlewares/authMiddleware');
const Aviso = require('../../../models/NotificacionSSU');

router.use(auth, (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  const id = Number(req.user.id);
  if (!Number.isSafeInteger(id) || id <= 0) return res.sendStatus(403);
  res.locals.destinatario = id;
  next();
});

router.get('/', async (req, res) => {
  const usuario_id = res.locals.destinatario;
  const vigente = req.query.historial !== '1';
  const limite = 30;
  const pagina = Number(req.query.pagina || 0);
  if (!Number.isSafeInteger(pagina) || pagina < 0 || pagina > 1000000) return res.sendStatus(400);
  try {
    const [filas, pendientes] = await Promise.all([
      Aviso.findAll({
        where: { usuario_id, vigente }, order: [['id', 'DESC']], offset: pagina * limite, limit: limite + 1,
        attributes: ['id', 'titulo', 'mensaje', 'fecha_lectura', 'createdAt'],
      }),
      Aviso.count({ where: { usuario_id, vigente: true, fecha_lectura: null } }),
    ]);
    res.json({ id: usuario_id, avisos: filas.slice(0, limite), mas: filas.length > limite, pendientes });
  } catch (e) {
    res.status(500).json({ message: 'No se pudieron consultar los avisos.' });
  }
});

router.put('/lecturas', async (req, res) => {
  const { claves, id, hasta } = req.body || {};
  const where = { usuario_id: res.locals.destinatario, fecha_lectura: null };
  // Importación única de lecturas de la versión anterior del portal.
  if (Array.isArray(claves) && claves.length && claves.length <= 500 &&
      claves.every(c => typeof c === 'string' && /^[a-f0-9]{64}$/.test(c))) {
    where.clave = claves;
  } else if (Number.isSafeInteger(id) && id > 0) {
    where.id = id;
  } else if (Number.isSafeInteger(hasta) && hasta > 0) {
    where.vigente = true;
    where.id = { [Op.lte]: hasta };
  } else return res.sendStatus(400);
  try {
    await Aviso.update({ fecha_lectura: new Date() }, { where });
    res.sendStatus(204);
  } catch (e) {
    res.status(500).json({ message: 'No se pudo registrar la lectura.' });
  }
});

module.exports = router;
