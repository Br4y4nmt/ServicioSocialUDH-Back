const Foto = require('../../../models/EvidenciaActividad');
const path = require('node:path');
const auth = require('../../../middlewares/authMiddleware');
const Actividad = require('../../../models/CronogramaActividad');
const { consultarTrabajo } = require('./services/permisosEvidencia');

module.exports = function archivoEvidencia(req, res, next, partes) {
  res.set('Cache-Control', 'private, no-store');
  res.set('X-Content-Type-Options', 'nosniff');
  const nombre = partes[1];
  if (partes.length !== 2 || !/^[a-z0-9_-]+\.(jpe?g|png|webp|gif|avif|bmp|heic|heif)$/i.test(nombre)) {
    return res.sendStatus(404);
  }
  return auth(req, res, async () => {
    try {
      const foto = await Foto.findOne({ where: { archivo: nombre } });
      if (!foto || foto.archivo !== nombre) return res.sendStatus(404);
      const actividad = await Actividad.findByPk(foto.actividad_id, { attributes: ['trabajo_social_id'] });
      if (!actividad) return res.sendStatus(404);
      await consultarTrabajo(actividad.trabajo_social_id, req.user);
      return res.sendFile(nombre, {
        root: path.join(__dirname, '../../../uploads/evidencias'), cacheControl: false,
      });
    } catch (error) {
      if (error.statusCode) return res.sendStatus(error.statusCode);
      return next(error);
    }
  });
};
