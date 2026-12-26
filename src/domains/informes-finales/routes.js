const express = require('express');
const multer = require('multer');

const {
  actualizarEstadoInforme,
  getInformesFinalesDocente,
  getInformesFinalesAprobados,
  guardarInformeFinal,
  getMotivoRechazoInforme,
} = require('./controller');

const authMiddleware = require(
  '../../../middlewares/authMiddleware'
);

const verificarRol = require(
  '../../../middlewares/verificarRol'
);

const verificarPermisoEstudiante = require('../../../middlewares/verificarPermisoEstudiante');

const router = express.Router();

const recibir = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
}).single('archivo');

function recibirInforme(req, res, next) {
  recibir(req, res, error => {
    if (!error) return next();
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ message: 'El informe supera el máximo de 10 MB.' });
    }
    return res.status(400).json({ message: 'No se pudo recibir el informe final.' });
  });
}

// ACTUALIZAR ESTADO DEL INFORME FINAL
router.patch(
  '/estado/:id',
  authMiddleware,
  verificarRol(
    'docente supervisor',
    'gestor-udh',
    'programa-academico'
  ),
  actualizarEstadoInforme
);

// OBTENER INFORMES FINALES DEL DOCENTE
router.get(
  '/docente',
  authMiddleware,
  verificarRol(
    'docente supervisor',
    'gestor-udh'
  ),
  getInformesFinalesDocente
);

// OBTENER INFORMES FINALES APROBADOS
router.get(
  '/aprobados',
  authMiddleware,
  verificarRol('gestor-udh'),
  getInformesFinalesAprobados
);

// GUARDAR INFORME FINAL
router.post(
  '/guardar',
  authMiddleware,
  verificarRol('alumno'),
  verificarPermisoEstudiante,
  recibirInforme,
  guardarInformeFinal
);

router.get(
  '/:trabajoId/motivo-rechazo',
  authMiddleware,
  verificarRol('alumno'),
  getMotivoRechazoInforme
);

module.exports = router;