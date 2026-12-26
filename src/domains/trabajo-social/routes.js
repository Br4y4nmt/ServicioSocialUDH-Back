const express = require('express');

const {
  getTrabajosSociales,
  anularTrabajoSocial,
  getTrabajoSocialByUsuario,
  getTrabajoSocialById,
  deleteTrabajoSeleccionado,
  declinarTrabajoSocial,
  updateTrabajoSocial,
  previsualizarGrupo,
  createTrabajoSocial
} = require('./controller');

const authMiddleware = require(
  '../../../middlewares/authMiddleware'
);

const verificarRol = require(
  '../../../middlewares/verificarRol'
);

const verificarPermisoEstudiante = require('../../../middlewares/verificarPermisoEstudiante');

const router = express.Router();

router.post(
  '/revisar-grupo',
  authMiddleware,
  verificarRol('alumno'),
  verificarPermisoEstudiante,
  previsualizarGrupo
);

router.post(
  '/',
  authMiddleware,
  verificarRol('alumno'),
  verificarPermisoEstudiante,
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

router.get('/gestor/anulaciones', authMiddleware, verificarRol('gestor-udh'),
  require('./services/anulaciones.service').historialAnulaciones);

router.post(
  '/trabajos-sociales/:trabajoId/anular',
  authMiddleware,
  verificarRol('gestor-udh'),
  anularTrabajoSocial
);

router.delete(
  '/seleccionado/:id',
  authMiddleware,
  verificarRol('alumno'),
  verificarPermisoEstudiante,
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