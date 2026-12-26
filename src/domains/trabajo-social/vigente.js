const Trabajo = require('../../../models/TrabajoSocialSeleccionado');

// Consultas que leen tablas hijas directamente, sin pasar por el expediente.
module.exports = async function exigirVigente(req, res, next) {
  try {
    const id = req.params.trabajo_id || req.params.trabajo_social_id || req.params.id;
    if (!/^\d+$/.test(id) || !await Trabajo.findByPk(id, { attributes: ['id'] })) {
      return res.status(404).json({ message: 'El registro no existe o no está vigente.' });
    }
    next();
  } catch (error) {
    next(error);
  }
};
