const router = require('express').Router();
const { DataTypes, UniqueConstraintError } = require('sequelize');
const { createHash } = require('node:crypto');
const db = require('../../../config/database');
const auth = require('../../../middlewares/authMiddleware');
const verificarRol = require('../../../middlewares/verificarRol');

const Comunicado = db.define('ComunicadoSSU', {
  id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
  clave_publicacion: { type: DataTypes.CHAR(64), unique: true },
  titulo: DataTypes.STRING(120),
  contenido: DataTypes.TEXT,
  gestor_id: DataTypes.INTEGER,
  publicado_en: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  retirado_en: DataTypes.DATE,
  retirado_por: DataTypes.INTEGER,
}, { tableName: 'comunicados_ssu', timestamps: false });

router.use(auth, (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});

router.get('/', async (req, res, next) => {
  try {
    const admin = req.userRole === 'gestor-udh' && req.query.gestion === '1';
    res.json(await Comunicado.findAll({
      where: admin ? {} : { retirado_en: null },
      attributes: ['id', 'titulo', 'contenido', 'publicado_en', 'retirado_en'],
      order: [['id', 'DESC']],
    }));
  } catch (e) { next(e); }
});

router.use(verificarRol('gestor-udh'));
router.post('/', async (req, res, next) => {
  const limpiar = valor => typeof valor === 'string' ? valor.trim() : '';
  const titulo = limpiar(req.body?.titulo);
  const contenido = limpiar(req.body?.contenido);
  if (!titulo || titulo.length > 120 || !contenido || contenido.length > 4000) {
    return res.status(400).json({ message: 'Completa el título y el contenido dentro de los límites indicados.' });
  }
  const clave_publicacion = createHash('sha256').update(JSON.stringify([titulo, contenido])).digest('hex');
  try {
    const anterior = await Comunicado.findOne({
      where: { titulo, contenido, retirado_en: null }, attributes: ['id'], useMaster: true,
    });
    if (anterior) return res.status(409).json({ message: 'Este comunicado ya está publicado.' });
    const fila = await Comunicado.create({ titulo, contenido, gestor_id: req.user.id, clave_publicacion });
    res.status(201).json({ id: fila.id, titulo, contenido, publicado_en: fila.publicado_en });
  } catch (e) { next(e); }
});

router.put('/:id/retirar', async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.sendStatus(400);
  try {
    const [n] = await Comunicado.update({ retirado_en: new Date(), retirado_por: req.user.id, clave_publicacion: null },
      { where: { id, retirado_en: null } });
    if (!n) return res.status(409).json({ message: 'El comunicado ya no está publicado.' });
    res.sendStatus(204);
  } catch (e) { next(e); }
});

router.use((error, req, res, next) => {
  if (error instanceof UniqueConstraintError) {
    return res.status(409).json({ message: 'Este comunicado ya está publicado.' });
  }
  console.error('Comunicados SSU', error.original?.code || error.name);
  res.status(500).json({ message: 'No se pudo procesar el comunicado.' });
});

module.exports = router;
