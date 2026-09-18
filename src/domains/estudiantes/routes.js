const express = require('express');

const {
  getEstudianteByUsuario,
  updateDatosEstudiante,
  getEstudiantes,
  updateEstadoEstudiante,
  getEstudiantesFinalizados,
  getSeguimiento,
} = require('./controller');

const authMiddleware = require(
  '../../../middlewares/authMiddleware'
);

const verificarRol = require(
  '../../../middlewares/verificarRol'
);

const router = express.Router();

router.get(
  '/',
  authMiddleware,
  verificarRol('gestor-udh'),
  getEstudiantes
);

router.get(
  '/usuario/:usuario_id',
  authMiddleware,
  verificarRol(
    'gestor-udh',
    'programa-academico',
    'docente supervisor',
    'alumno'
  ),
  getEstudianteByUsuario
);

router.put(
  '/actualizar-celular/:usuario_id',
  authMiddleware,
  verificarRol(
    'alumno',
    'gestor-udh',
    'programa-academico'
  ),
  updateDatosEstudiante
);

router.get(
  '/finalizados',
  authMiddleware,
  verificarRol(
    'gestor-udh',
    'programa-academico'
  ),
  getEstudiantesFinalizados
);

router.get(
  '/:idEstudiante/seguimiento',
  authMiddleware,
  verificarRol(
    'gestor-udh',
    'docente supervisor',
    'programa-academico'
  ),
  getSeguimiento
);

router.patch(
  '/:id_estudiante/estado',
  authMiddleware,
  verificarRol('gestor-udh'),
  updateEstadoEstudiante
);

module.exports = router;