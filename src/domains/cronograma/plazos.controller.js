const Config = require('../../../models/SystemConfig');
const { campos, extraer, validar } = require('./utils/plazos');

module.exports = async (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  try {
    if (req.method === 'PUT') {
      const { anterior, nuevos } = req.body || {};
      if (!validar(anterior) || !validar(nuevos)) {
        return res.status(400).json({ message: 'Usa días enteros no negativos y al menos un día para corregir.' });
      }
      const [cambios] = await Config.update({ ...extraer(nuevos), updated_at: new Date() },
        { where: { id: 1, ...extraer(anterior) } });
      if (!cambios) return res.status(409).json({ message: 'La configuración cambió. Recarga los valores antes de guardar.' });
      return res.json(extraer(nuevos));
    }
    const config = await Config.findByPk(1, { attributes: campos });
    if (!config) return res.status(404).json({ message: 'Falta la configuración del sistema.' });
    return res.json(extraer(config));
  } catch (error) {
    console.error('Error en plazos de evidencias', error.name, error.original?.code);
    return res.status(500).json({ message: 'No se pudo procesar la configuración de plazos.' });
  }
};
