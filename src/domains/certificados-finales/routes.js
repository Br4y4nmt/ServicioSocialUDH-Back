const express = require('express');

const {
  getCertificadosGrupo,
  generarCertificadoFinal,
  obtenerDocumentoCertificadoFinal,
} = require('./controller');

const authMiddleware = require(
  '../../../middlewares/authMiddleware'
);

const verificarRol = require(
  '../../../middlewares/verificarRol'
);

const router = express.Router();

// OBTENER CERTIFICADOS FINALES DEL GRUPO
router.get(
  '/grupo/:trabajo_id',
  authMiddleware,
  verificarRol(
    'alumno',
    'docente supervisor',
    'gestor-udh',
    'programa-academico'
  ),
  getCertificadosGrupo
);

// GENERAR CERTIFICADO FINAL
router.post(
  '/informe/:id/certificado-final',
  authMiddleware,
  verificarRol('gestor-udh'),
  generarCertificadoFinal
);

// OBTENER DOCUMENTO PDF DEL CERTIFICADO FINAL
router.get(
  '/documento-certificado-final/:id',
  obtenerDocumentoCertificadoFinal
);

module.exports = router;