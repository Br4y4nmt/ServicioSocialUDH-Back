const { buscarMembresia } = require('../src/domains/integrantes/services/miGrupo.service');

module.exports = async function verificarPermisoEstudiante(req, res, next) {
  if (req.userRole !== 'alumno') return next();

  try {
    if (await buscarMembresia(req.user.id)) {
      return res.status(403).json({ message: 'Como integrante solo puedes consultar tu grupo.' });
    }
  } catch (error) {
    console.error('Error al verificar la membresía', error);
    return res.status(500).json({ message: 'No se pudieron verificar los permisos.' });
  }

  return next();
};
