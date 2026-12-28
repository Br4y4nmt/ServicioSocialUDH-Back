const multer = require('multer');
const { PDFDocument } = require('pdf-lib');
const { DataTypes } = require('sequelize');
const db = require('../../../config/database');

const Adjuntos = db.define('AdjuntoComunicado', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  comunicado_id: DataTypes.INTEGER.UNSIGNED,
  nombre: DataTypes.STRING(180),
  tipo: DataTypes.STRING(32),
  tamano: DataTypes.INTEGER.UNSIGNED,
  datos: DataTypes.BLOB('medium'),
}, { tableName: 'adjuntos_comunicados_ssu', timestamps: false });

const recibir = multer({
  storage: multer.memoryStorage(),
  limits: { files: 3, fileSize: 5 * 1024 * 1024, fields: 8, fieldSize: 24000 },
}).array('adjuntos', 3);

async function validar({ buffer, originalname, mimetype }) {
  const nombre = Buffer.from(originalname, 'latin1').toString('utf8')
    .replace(/[\x00-\x1f\x7f/\\<>:"|?*\u202a-\u202e]/g, '_').trim();
  if (nombre.length > 180) throw new Error();
  const cabecera = buffer.subarray(0, 8).toString('hex');
  if (/\.pdf$/i.test(nombre) && mimetype === 'application/pdf' && cabecera.startsWith('255044462d')) {
    const pdf = await PDFDocument.load(buffer, { updateMetadata: false });
    if (!pdf.getPageCount()) throw new Error();
  } else if (/\.png$/i.test(nombre) && mimetype === 'image/png' && cabecera === '89504e470d0a1a0a') {
    if (buffer.length < 45 || buffer.subarray(-8).toString('hex') !== '49454e44ae426082') throw new Error();
  } else if (/\.jpe?g$/i.test(nombre) && mimetype === 'image/jpeg' && cabecera.startsWith('ffd8ff')) {
    if (buffer.length < 32 || buffer.subarray(-2).toString('hex') !== 'ffd9') throw new Error();
  } else throw new Error();
  return { nombre, tipo: mimetype, tamano: buffer.length, datos: buffer };
}

function recibirAdjuntos(req, res, next) {
  recibir(req, res, async error => {
    if (error) return res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400)
      .json({ message: 'Adjunta hasta 3 archivos de 5 MB cada uno.' });
    req.adjuntos = [];
    try {
      for (const archivo of req.files || []) req.adjuntos.push(await validar(archivo));
    } catch {
      return res.status(400).json({ message: 'Revisa los archivos. Se admiten PDF sin contraseña, JPG y PNG.' });
    }
    next();
  });
}

async function incluirAdjuntos(filas) {
  if (!filas.length) return;
  const lista = await Adjuntos.findAll({
    attributes: ['id', 'comunicado_id', 'nombre', 'tipo', 'tamano'],
    where: { comunicado_id: filas.map(f => f.id) }, order: [['id', 'ASC']], raw: true,
  });
  const porId = new Map(filas.map(f => [f.id, f.adjuntos = []]));
  for (const { comunicado_id, ...adjunto } of lista) porId.get(comunicado_id).push(adjunto);
}

module.exports = { Adjuntos, recibirAdjuntos, incluirAdjuntos };
