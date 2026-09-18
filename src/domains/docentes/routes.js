const express = require('express');

const {
  getDocentes,
  getDocentesByPrograma,
  getDocenteByUsuario,
  getDatosDocenteByUsuario,
  getPerfilDocente,
  updatePerfilDocente,
  updateDocente,
  resetDocente,
  updateCelularFirma,
  deleteDocente,
  getTrabajosSociales,
  getAsesorias,
  updateAsesor,
} = require('./controller');

const authMiddleware = require(
  '../../../middlewares/authMiddleware'
);

const verificarRol = require(
  '../../../middlewares/verificarRol'
);

const uploadFirma = require(
  './middlewares/uploadFirma.middleware'
);

const router = express.Router();

router.get(
  '/perfil',
  authMiddleware,
  getPerfilDocente
);

router.get(
  '/',
  authMiddleware,
  verificarRol(
    'gestor-udh',
    'programa-academico',
    'alumno'
  ),
  getDocentes
);

router.get(
  '/programa/:programa_id',
  authMiddleware,
  verificarRol(
    'gestor-udh',
    'programa-academico',
    'docente supervisor',
    'alumno'
  ),
  getDocentesByPrograma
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
  getDocenteByUsuario
);

router.get(
  '/datos/usuario/:usuario_id',
  authMiddleware,
  verificarRol(
    'gestor-udh',
    'programa-academico',
    'docente supervisor'
  ),
  getDatosDocenteByUsuario
);

router.get(
  '/asesorias',
  authMiddleware,
  verificarRol('gestor-udh'),
  getAsesorias
);

router.put(
  '/asesorias/:trabajoId',
  authMiddleware,
  verificarRol('gestor-udh'),
  updateAsesor
);

router.put(
  '/',
  authMiddleware,
  verificarRol(
    'docente supervisor',
    'gestor-udh',
    'programa-academico'
  ),
  uploadFirma.single('firma_digital'),
  updatePerfilDocente
);

router.put(
  '/reiniciar-datos/:id_docente',
  authMiddleware,
  verificarRol(
    'gestor-udh',
    'programa-academico'
  ),
  resetDocente
);

router.put(
  '/actualizar-celular/:id_usuario',
  authMiddleware,
  verificarRol(
    'docente supervisor',
    'gestor-udh',
    'programa-academico'
  ),
  uploadFirma.single('firma_digital'),
  updateCelularFirma
);

router.get(
  '/:docenteId/trabajos-sociales',
  authMiddleware,
  verificarRol(
    'docente supervisor',
    'gestor-udh'
  ),
  getTrabajosSociales
);

router.put(
  '/:id_docente',
  authMiddleware,
  verificarRol(
    'gestor-udh',
    'programa-academico'
  ),
  updateDocente
);

router.delete(
  '/:id_docente',
  authMiddleware,
  verificarRol(
    'gestor-udh',
    'programa-academico'
  ),
  deleteDocente
);

module.exports = router;