const express = require('express');
const multer = require('multer');

const {
  previsualizarPlanPdf,
  guardarPlanPdf,
  corregirPlan,
  getObservacionPlan,
} = require('./controller');

const authMiddleware = require('../../../middlewares/authMiddleware');
const verificarRol = require('../../../middlewares/verificarRol');

const router = express.Router();

const uploadAnexo = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== 'application/pdf') {
      return cb(
        new Error('Solo se permiten archivos PDF')
      );
    }

    cb(null, true);
  },
});

// PREVISUALIZAR PLAN DE SERVICIO SOCIAL
router.post(
  '/previsualizar',
  authMiddleware,
  verificarRol('alumno'),
  uploadAnexo.single('anexo'),
  previsualizarPlanPdf
);

// GUARDAR PLAN DE SERVICIO SOCIAL
router.post(
  '/guardar',
  authMiddleware,
  verificarRol('alumno'),
  uploadAnexo.single('anexo'),
  guardarPlanPdf
);

// CORREGIR PLAN RECHAZADO
router.patch(
  '/:id/corregir',
  authMiddleware,
  verificarRol('alumno'),
  corregirPlan
);

router.get(
  '/:trabajoId/observacion',
  authMiddleware,
  verificarRol('alumno'),
  getObservacionPlan
);

module.exports = router;      