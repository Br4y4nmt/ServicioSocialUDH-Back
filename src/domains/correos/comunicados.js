const router = require('express').Router();
const { DataTypes, UniqueConstraintError, Op, QueryTypes } = require('sequelize');
const { createHash } = require('node:crypto');
const db = require('../../../config/database');
const auth = require('../../../middlewares/authMiddleware');
const verificarRol = require('../../../middlewares/verificarRol');
const { Adjuntos, recibirAdjuntos, incluirAdjuntos } = require('./adjuntos');
const destinos = ['todos', 'alumno', 'docente supervisor', 'programa-academico', 'gestor-udh'];

const prioridades = ['informativo', 'importante', 'urgente'];
const sinVencer = ahora => ({ [Op.or]: [null, { [Op.gt]: ahora }] });

function fechaISO(valor) {
  if (valor === null) return null;
  if (typeof valor !== 'string') return false;
  const fecha = new Date(valor);
  return Number.isFinite(+fecha) && fecha.toISOString() === valor &&
    fecha.getUTCFullYear() >= 1000 && fecha.getUTCFullYear() <= 9999 ? fecha : false;
}

const Comunicado = db.define('ComunicadoSSU', {
  id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
  clave_publicacion: { type: DataTypes.CHAR(64), unique: true },
  titulo: DataTypes.STRING(120),
  contenido: DataTypes.TEXT,
  prioridad: { type: DataTypes.ENUM(...prioridades), defaultValue: 'informativo' },
  inicio_en: DataTypes.DATE,
  fin_en: DataTypes.DATE,
  destinatario: { type: DataTypes.ENUM(...destinos), allowNull: false, defaultValue: 'todos' },
  gestor_id: DataTypes.INTEGER,
  publicado_en: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  retirado_en: DataTypes.DATE,
  retirado_por: DataTypes.INTEGER,
}, { tableName: 'comunicados_ssu', timestamps: false });

router.use(auth, (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});

function visibles(rol) {
  const ahora = new Date();
  return {
    retirado_en: null,
    inicio_en: { [Op.or]: [null, { [Op.lte]: ahora }] },
    fin_en: sinVencer(ahora),
    destinatario: destinos.includes(rol) ? ['todos', rol] : 'todos',
  };
}

router.get('/', async (req, res, next) => {
  try {
    const admin = req.userRole === 'gestor-udh' && req.query.gestion === '1';
    const filas = await Comunicado.findAll({
      raw: true,
      where: admin ? {} : visibles(req.userRole),
      attributes: ['id', 'titulo', 'contenido', 'destinatario', 'prioridad', 'inicio_en', 'fin_en', 'publicado_en', 'retirado_en'],
      order: admin ? [['id', 'DESC']] : [['prioridad', 'DESC'], ['id', 'DESC']],
    });
    if (!admin && filas.length) {
      const lecturas = await db.query(
        'SELECT comunicado_id, leido_en, visualizado_en FROM lecturas_comunicados_ssu WHERE usuario_id = :usuario AND comunicado_id IN (:ids)',
        { type: QueryTypes.SELECT, replacements: { usuario: req.user.id, ids: filas.map(f => f.id) } });
      const fechas = new Map(lecturas.map(l => [l.comunicado_id, l]));
      for (const fila of filas) {
        const registro = fechas.get(fila.id);
        fila.leido_en = registro?.leido_en || null;
        fila.visualizado_en = registro?.visualizado_en || null;
      }
    }
    await incluirAdjuntos(filas);
    res.json(filas);
  } catch (e) { next(e); }
});

router.param('id', (req, res, next, valor) => {
  const id = Number(valor);
  if (!Number.isSafeInteger(id) || id < 1) return res.sendStatus(400);
  req.comunicadoId = id;
  next();
});

router.get('/:id/adjuntos/:archivo', async (req, res, next) => {
  try {
    const id = Number(req.params.archivo);
    if (!Number.isSafeInteger(id) || id < 1) return res.sendStatus(400);
    const permisos = req.userRole === 'gestor-udh' ? {} : visibles(req.userRole);
    const aviso = await Comunicado.findOne({ attributes: ['id'], where: { id: req.comunicadoId, ...permisos } });
    if (!aviso) return res.sendStatus(404);
    const archivo = await Adjuntos.findOne({ where: { id, comunicado_id: aviso.id } });
    if (!archivo) return res.sendStatus(404);
    res.attachment(archivo.nombre).type(archivo.tipo).send(archivo.datos);
  } catch (e) { next(e); }
});

async function registrar(req, res, next, visualizacion) {
  try {
    const campo = visualizacion ? 'visualizado_en' : 'leido_en';
    const replacements = { id: req.comunicadoId, usuario: req.user.id, rol: req.userRole, ahora: new Date() };
    await db.query(`INSERT INTO lecturas_comunicados_ssu (comunicado_id, usuario_id, ${campo})
      SELECT c.id, u.id_usuario, :ahora FROM comunicados_ssu c
      JOIN usuario u ON u.id_usuario = :usuario
      JOIN roles r ON r.id_rol = u.rol_id AND r.nombre_rol = :rol
      WHERE c.id = :id AND c.retirado_en IS NULL AND c.destinatario IN ('todos', :rol)
        ${visualizacion ? "AND c.prioridad IN ('urgente','importante')" : ''}
        AND (c.inicio_en IS NULL OR c.inicio_en <= :ahora)
        AND (c.fin_en IS NULL OR c.fin_en > :ahora)
      ON DUPLICATE KEY UPDATE ${campo} = COALESCE(lecturas_comunicados_ssu.${campo}, :ahora)`, { replacements });
    const [lectura] = await db.query(`SELECT ${campo} FROM lecturas_comunicados_ssu
      WHERE comunicado_id = :id AND usuario_id = :usuario`,
      { type: QueryTypes.SELECT, replacements, useMaster: true });
    if (!lectura?.[campo]) return res.sendStatus(404);
    res.json(lectura);
  } catch (e) { next(e); }
}

router.put('/:id/lectura', (req, res, next) => registrar(req, res, next, false));
router.put('/:id/visualizacion', (req, res, next) => registrar(req, res, next, true));

router.use(verificarRol('gestor-udh'));
router.get('/:id/estadisticas', async (req, res, next) => {
  const pagina = Number(req.query.pagina || 0);
  const filtro = req.query.filtro || 'todos';
  if (!Number.isSafeInteger(pagina) || pagina < 0 || pagina > 1000000 ||
      !['todos', 'leidos', 'pendientes'].includes(filtro)) return res.sendStatus(400);
  try {
    const fila = await Comunicado.findByPk(req.comunicadoId, { attributes: ['destinatario'] });
    if (!fila) return res.sendStatus(404);
    const base = `FROM usuario u JOIN roles r ON r.id_rol = u.rol_id
      LEFT JOIN lecturas_comunicados_ssu l ON l.usuario_id = u.id_usuario AND l.comunicado_id = :id
      WHERE (:grupo = 'todos' OR r.nombre_rol = :grupo)`;
    const limite = 10;
    const opciones = { type: QueryTypes.SELECT, replacements: {
      id: req.comunicadoId, grupo: fila.destinatario, limite, offset: pagina * limite,
    } };
    const [totales] = await db.query('SELECT COUNT(*) total, COUNT(l.leido_en) leidos, COUNT(l.visualizado_en) visualizados ' + base, opciones);
    const condicion = filtro === 'todos' ? '' : filtro === 'leidos' ? ' AND l.leido_en IS NOT NULL' : ' AND l.leido_en IS NULL';
    const usuarios = await db.query(`SELECT u.email, l.leido_en, l.visualizado_en ${base} ${condicion}
      ORDER BY u.email LIMIT :limite OFFSET :offset`, opciones);
    res.json({ ...totales, pendientes: totales.total - totales.leidos, limite, usuarios });
  } catch (e) { next(e); }
});
router.post('/', recibirAdjuntos, async (req, res, next) => {
  const limpiar = valor => typeof valor === 'string' ? valor.trim() : '';
  const titulo = limpiar(req.body?.titulo);
  const contenido = limpiar(req.body?.contenido);
  const { destinatario = 'todos', prioridad = 'informativo', inicio_en = null, fin_en = null } = req.body || {};
  const inicio = fechaISO(inicio_en);
  const fin = fechaISO(fin_en);
  const ahora = new Date();
  if (!prioridades.includes(prioridad)) return res.status(400).json({ message: 'Prioridad no válida.' });
  if (inicio === false || fin === false || (fin && (fin <= ahora || (inicio && fin <= inicio)))) {
    return res.status(400).json({ message: 'Revisa las fechas. El fin debe ser posterior al inicio y a la hora actual.' });
  }
  if (!destinos.includes(destinatario)) {
    return res.status(400).json({ message: 'Selecciona un grupo de destinatarios válido.' });
  }
  if (!titulo || titulo.length > 120 || !contenido || contenido.length > 4000) {
    return res.status(400).json({ message: 'Completa el título y el contenido dentro de los límites indicados.' });
  }
  // Mantener la clave original de los comunicados generales existentes.
  const datos = destinatario === 'todos' ? [titulo, contenido] : [titulo, contenido, destinatario];
  const clave_publicacion = createHash('sha256').update(JSON.stringify(datos)).digest('hex');
  try {
    await Comunicado.update({ clave_publicacion: null }, {
      where: { clave_publicacion, fin_en: { [Op.lte]: ahora } },
    });
    const anterior = await Comunicado.findOne({
      where: { titulo, contenido, destinatario, retirado_en: null, fin_en: sinVencer(ahora) }, attributes: ['id'], useMaster: true,
    });
    if (anterior) return res.status(409).json({ message: 'Este comunicado ya está publicado.' });
    const fila = await db.transaction(async transaction => {
      const aviso = await Comunicado.create({ titulo, contenido, destinatario, prioridad,
        inicio_en: inicio && inicio > ahora ? inicio : null, fin_en: fin, gestor_id: req.user.id, clave_publicacion }, { transaction });
      for (const archivo of req.adjuntos) {
        await Adjuntos.create({ ...archivo, comunicado_id: aviso.id }, { transaction });
      }
      return aviso;
    });
    res.status(201).json({ id: fila.id, titulo, contenido, publicado_en: fila.publicado_en });
  } catch (e) { next(e); }
});

router.put('/:id/retirar', async (req, res, next) => {
  const id = req.comunicadoId;
  try {
    const [n] = await Comunicado.update({ retirado_en: new Date(), retirado_por: req.user.id, clave_publicacion: null },
      { where: { id, retirado_en: null, fin_en: sinVencer(new Date()) } });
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
