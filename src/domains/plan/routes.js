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

const verificarPermisoEstudiante = require('../../../middlewares/verificarPermisoEstudiante');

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

const institucion = require('./services/cambioInstitucion');
const oficina = [authMiddleware, verificarRol('gestor-udh')];
router.get('/instituciones', ...oficina, institucion.listar);
router.get('/:trabajoId/institucion', ...oficina, institucion.consultar);
router.get('/:trabajoId/institucion/:cambioId/plan/:version', ...oficina, institucion.descargar);
const convenioCambio = multer({
  storage: multer.memoryStorage(), limits: { files: 1, fields: 8, fileSize: 10 * 1024 * 1024 },
}).single('convenio');
router.post('/:trabajoId/institucion', ...oficina, (req, res, next) => {
  convenioCambio(req, res, err => {
    if (!err) return next();
    res.status(400).json({ message: 'Adjunta un solo convenio PDF de hasta 10 MB.' });
  });
}, institucion.registrar);

const borrador = require('./borrador.controller');
const responsable = [authMiddleware, verificarRol('alumno'), verificarPermisoEstudiante];
router.get('/:trabajoId/plazo', authMiddleware, verificarRol('alumno'), require('./services/plazoExcepcional').consultarPropio);
router.put('/:trabajoId/borrador', ...responsable, borrador.recibir, borrador.guardar);
router.get('/:trabajoId/borrador', authMiddleware, verificarRol('alumno'), borrador.recuperar);
router.get('/:trabajoId/borrador/original', authMiddleware, verificarRol('alumno'), borrador.original);
router.get('/:trabajoId/borrador/convenio/:version', authMiddleware, verificarRol('alumno'), borrador.convenio);

// PREVISUALIZAR PLAN DE SERVICIO SOCIAL
router.post(
  '/previsualizar',
  authMiddleware,
  verificarRol('alumno'),
  verificarPermisoEstudiante,
  uploadAnexo.single('anexo'),
  previsualizarPlanPdf
);

// GUARDAR PLAN DE SERVICIO SOCIAL
router.post(
  '/guardar',
  authMiddleware,
  verificarRol('alumno'),
  verificarPermisoEstudiante,
  uploadAnexo.single('anexo'),
  guardarPlanPdf
);

// CORREGIR PLAN RECHAZADO
router.patch(
  '/:id/corregir',
  authMiddleware,
  verificarRol('alumno'),
  verificarPermisoEstudiante,
  corregirPlan
);

router.get(
  '/:trabajoId/observacion',
  authMiddleware,
  verificarRol('alumno'),
  getObservacionPlan
);

module.exports = router;
