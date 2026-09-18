const express = require('express');

const {
  getTrabajosSociales,
  deleteTrabajoSocial,
  getTrabajoSocialByUsuario,
  getTrabajoSocialById,
  deleteTrabajoSeleccionado,
  declinarTrabajoSocial,
  updateTrabajoSocial,
  createTrabajoSocial
} = require('./controller');

const authMiddleware = require(
  '../../../middlewares/authMiddleware'
);

const verificarRol = require(
  '../../../middlewares/verificarRol'
);

const router = express.Router();

router.post(
  '/',
  authMiddleware,
  verificarRol('alumno'),
  createTrabajoSocial
);

router.get(
  '/trabajos-sociales',
  authMiddleware,
  verificarRol(
    'gestor-udh',
    'docente supervisor',
    'programa-academico'
  ),
  getTrabajosSociales
);

router.get(
  '/usuario/:usuario_id',
  authMiddleware,
  verificarRol(
    'alumno',
    'docente supervisor',
    'gestor-udh'
  ),
  getTrabajoSocialByUsuario
);

router.delete(
  '/trabajos-sociales/:trabajoId',
  authMiddleware,
  verificarRol('gestor-udh'),
  deleteTrabajoSocial
);

router.delete(
  '/seleccionado/:id',
  authMiddleware,
  deleteTrabajoSeleccionado
);

router.post(
  '/declinar',
  authMiddleware,
  verificarRol('docente supervisor'),
  declinarTrabajoSocial
);

router.put(
  '/:id',
  authMiddleware,
  verificarRol(
    'docente supervisor',
    'gestor-udh'
  ),
  updateTrabajoSocial
);

router.get(
  '/:id',
  authMiddleware,
  verificarRol(
    'alumno',
    'docente supervisor',
    'gestor-udh'
  ),
  getTrabajoSocialById
);

module.exports = router;