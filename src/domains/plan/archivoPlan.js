const path = require('node:path');
const auth = require('../../../middlewares/authMiddleware');
const Trabajo = require('../../../models/TrabajoSocialSeleccionado');
const { verificarLectura } = require('./services/permisosPlan');

// Se ejecuta antes de express.static para incluir los planes ya desplegados.
module.exports = function archivoPlan(req, res, next) {
  let partes;
  try {
    const ruta = decodeURIComponent(req.path).replace(/\\/g, '/');
    partes = path.posix.normalize('/' + ruta).split('/').filter(Boolean);
  } catch {
    return res.sendStatus(400);
  }
  if (partes[0]?.toLowerCase() === 'evidencias') {
    return require('../cronograma/archivoEvidencia')(req, res, next, partes);
  }
  if (partes[0]?.toLowerCase() !== 'planes_labor_social') return next();
  res.set('Cache-Control', 'private, no-store');
  if (partes.length !== 2 || !/^[a-z0-9_.-]+\.pdf$/i.test(partes[1])) return res.sendStatus(404);
  return auth(req, res, async () => {
    try {
      const trabajo = await Trabajo.findOne({
        where: { archivo_plan_social: partes[1], estado_plan_labor_social: 'aceptado' },
        attributes: ['id', 'usuario_id', 'docente_id', 'archivo_plan_social', 'conformidad_plan_social'],
      });
      if (!trabajo || !['pendiente', 'aceptado'].includes(trabajo.conformidad_plan_social)) {
        return res.sendStatus(404);
      }
      await verificarLectura(trabajo, req.user);
      return res.sendFile(trabajo.archivo_plan_social, {
        root: path.join(__dirname, '../../../uploads/planes_labor_social'),
        cacheControl: false,
      });
    } catch (error) {
      if (error.status === 403) return res.status(403).json({ message: error.message });
      return next(error);
    }
  });
};
