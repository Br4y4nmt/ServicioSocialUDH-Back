const express = require('express');

const {
  getCartasGrupo,
  aprobarCartaTermino,
  solicitarCartaTermino,
  responderCartaTermino,
} = require('./controller');

const authMiddleware = require(
  '../../../middlewares/authMiddleware'
);

const verificarRol = require(
  '../../../middlewares/verificarRol'
);

const router = express.Router();

// OBTENER CARTAS DE TÉRMINO DEL GRUPO
router.get(
  '/grupo/:trabajo_id',
  authMiddleware,
  verificarRol(
    'alumno',
    'docente supervisor',
    'gestor-udh',
    'programa-academico'
  ),
  getCartasGrupo
);

// APROBAR CARTA DE TÉRMINO
router.post(
  '/termino/:id/aprobar',
  authMiddleware,
  verificarRol('docente supervisor'),
  aprobarCartaTermino
);

// SOLICITAR CARTA DE TÉRMINO
router.patch(
  '/:id/solicitar-carta-termino',
  authMiddleware,
  verificarRol('alumno'),
  solicitarCartaTermino
);

// RESPONDER SOLICITUD DE CARTA DE TÉRMINO
router.patch(
  '/:id/respuesta-carta-termino',
  authMiddleware,
  verificarRol('docente supervisor'),
  responderCartaTermino
);

module.exports = router;