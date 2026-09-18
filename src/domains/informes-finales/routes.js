const express = require('express');
const multer = require('multer');
const path = require('path');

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

const router = express.Router();

const storageInformeFinal = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/informes_finales');
  },
  filename: function (req, file, cb) {
    const uniqueName =
      `informe_final_${Date.now()}${path.extname(file.originalname)}`;

    cb(null, uniqueName);
  },
});

const uploadInformeFinal = multer({
  storage: storageInformeFinal,
  fileFilter: function (req, file, cb) {
    const ext = path.extname(file.originalname);

    if (ext !== '.pdf') {
      return cb(
        new Error('Solo se permiten archivos PDF')
      );
    }

    cb(null, true);
  },
});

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
  uploadInformeFinal.single('archivo'),
  guardarInformeFinal
);

router.get(
  '/:trabajoId/motivo-rechazo',
  authMiddleware,
  verificarRol('alumno'),
  getMotivoRechazoInforme
);

module.exports = router;