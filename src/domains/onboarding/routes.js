const router = require('express').Router();
const { UniqueConstraintError } = require('sequelize');
const auth = require('../../../middlewares/authMiddleware');
const Progreso = require('../../../models/UsuarioOnboarding');

const estados = Progreso.rawAttributes.estado.values;
const enteroPositivo = n => Number.isInteger(n) && n > 0 && n <= 65535;
const ruta = router.route('/:guia/:version');

ruta.all(auth, (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  const { guia, version } = req.params;
  const usuario = Number(req.user.id);
  if (!Number.isSafeInteger(usuario) || usuario < 1) {
    return res.status(401).json({ message: 'No se pudo identificar tu cuenta.' });
  }
  if (!/^[a-z][a-z0-9_-]{0,99}$/.test(guia) || !/^[1-9]\d*$/.test(version) || !enteroPositivo(Number(version))) {
    return res.status(400).json({ message: 'El identificador o la versión de la guía no es válido.' });
  }
  res.locals.clave = { usuario_id: usuario, guia, version: Number(version) };
  next();
});

function consultar(where) {
  return Progreso.findOne({
    where, attributes: ['guia', 'version', 'paso_actual', 'estado', 'revision', 'fecha'], raw: true,
  });
}

ruta.get(async (req, res) => {
  const { guia, version } = res.locals.clave;
  const progreso = await consultar(res.locals.clave);
  res.json(progreso || { guia, version, paso_actual: 1, estado: 'sin_iniciar', revision: 0, fecha: null });
});

ruta.put(async (req, res) => {
  const { paso_actual, estado, revision } = req.body || {};
  if (!enteroPositivo(paso_actual) || !estados.includes(estado) ||
      !Number.isInteger(revision) || revision < 0 || revision >= 4294967295) {
    return res.status(400).json({ message: 'Revisa el paso, el estado y la revisión de la guía.' });
  }
  const clave = res.locals.clave;
  let guardado;
  if (revision === 0) {
    try {
      await Progreso.create({ ...clave, paso_actual, estado });
      guardado = true;
    } catch (err) {
      if (!(err instanceof UniqueConstraintError)) throw err;
    }
  } else {
    const [filas] = await Progreso.update({ paso_actual, estado, revision: revision + 1, fecha: new Date() },
      { where: { ...clave, revision } });
    guardado = filas === 1;
  }
  const actual = await consultar(clave);
  if (!guardado && (actual?.paso_actual !== paso_actual || actual?.estado !== estado)) {
    return res.status(409).json({ message: 'El avance cambió en otra sesión. Actualiza la guía.', actual });
  }
  res.json(actual);
});

module.exports = router;
