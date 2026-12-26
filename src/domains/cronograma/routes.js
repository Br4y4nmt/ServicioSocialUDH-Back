const express = require('express');

const {
  uploadEvidencia,
  getCronogramaByTrabajo,
  getProcesoCronograma,
  getCronogramaByUsuario,
  updateEstadoActividad,
  updateObservacion,
  habilitarCorreccion,
  getFechasFinPrimero,
  actualizarFecha,
  getVencidosSinEvidencia,
} = require('./controller');

const authMiddleware = require(
  '../../../middlewares/authMiddleware'
);

const verificarRol = require(
  '../../../middlewares/verificarRol'
);

const upload = require(
  '../../../middlewares/multerConfig'
);

const verificarPermisoEstudiante = require('../../../middlewares/verificarPermisoEstudiante');

const router = express.Router();
router.use('/habilitaciones', require('./habilitaciones.routes'));
router.get('/cambios-fecha/:id/plan/:version', authMiddleware, verificarRol('gestor-udh'),
  require('./services/historialFechas').descargar);
const plazos = require('./plazos.controller');
router.get('/plazos', authMiddleware, verificarRol('gestor-udh'), plazos);
router.put('/plazos', authMiddleware, verificarRol('gestor-udh'), plazos);

router.post(
  '/evidencia/:actividad_id',
  authMiddleware,
  verificarRol('alumno'),
  verificarPermisoEstudiante,
  upload.single('evidencia'),
  uploadEvidencia
);

router.get(
  '/vencidos-sin-evidencia',
  authMiddleware,
  verificarRol('gestor-udh'),
  getVencidosSinEvidencia
);

router.get(
  '/fecha-fin-primero/:usuarioId',
  authMiddleware,
  verificarRol(
    'gestor-udh',
    'docente supervisor'
  ),
  getFechasFinPrimero
);

router.get(
  '/trabajo/:trabajo_social_id/proceso',
  authMiddleware,
  verificarRol(
    'alumno',
    'docente supervisor',
    'gestor-udh',
    'programa-academico'
  ),
  getProcesoCronograma
);

router.get(
  '/trabajo/:trabajo_social_id',
  authMiddleware,
  verificarRol(
    'alumno',
    'docente supervisor',
    'gestor-udh',
    'programa-academico'
  ),
  getCronogramaByTrabajo
);

router.patch(
  '/:id/estado',
  authMiddleware,
  verificarRol(
    'docente supervisor',
    'gestor-udh',
    'programa-academico'
  ),
  updateEstadoActividad
);

router.patch(
  '/:id/observacion',
  authMiddleware,
  verificarRol(
    'docente supervisor',
    'gestor-udh',
    'programa-academico'
  ),
  updateObservacion
);

router.patch(
  '/:id/habilitar-correccion',
  authMiddleware,
  verificarRol('alumno'),
  verificarPermisoEstudiante,
  habilitarCorreccion
);

router.put(
  '/trabajos/:id/fechas',
  authMiddleware,
  verificarRol('gestor-udh'),
  actualizarFecha
);

router.get(
  '/:usuario_id',
  authMiddleware,
  verificarRol(
    'alumno',
    'docente supervisor',
    'gestor-udh',
    'programa-academico'
  ),
  getCronogramaByUsuario
);

module.exports = router;