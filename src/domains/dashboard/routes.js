const express = require('express');

const {
    getEstudiantesPorPrograma,
    getTotalTrabajosSocialesActivos,
    getTotalCertificadosFinales,
    getTotalLineasAccion,
    getAlumnosPorMes,
    getEstudiantesPorFacultad,
    getTopProgramas,
    getTopLineasAccion,
    getTotalEstudiantes,
    getUltimosEstudiantes,
    getResumenEstudiantes
} = require('./controller');

const authMiddleware = require('../../../middlewares/authMiddleware');
const verificarRol = require('../../../middlewares/verificarRol');
const router = express.Router();

router.get(
    '/estudiantes-por-programa',
    getEstudiantesPorPrograma
);

router.get(
    '/total-trabajos-sociales-activos',
    getTotalTrabajosSocialesActivos
);

router.get(
    '/total-certificados-finales',
    getTotalCertificadosFinales
);

router.get(
    '/total-lineas-accion',
    getTotalLineasAccion
);

router.get(
    '/alumnos-por-mes',
    authMiddleware,
    verificarRol('gestor-udh'),
    getAlumnosPorMes
);

router.get(
    '/estudiantes-por-facultad',
    authMiddleware,
    verificarRol('gestor-udh'),
    getEstudiantesPorFacultad
);

router.get(
    '/top-programas',
    authMiddleware,
    verificarRol('gestor-udh'),
    getTopProgramas
);

router.get(
    '/top-lineas-accion',
    authMiddleware,
    verificarRol('gestor-udh'),
    getTopLineasAccion
);

router.get(
    '/total-estudiantes',
    authMiddleware,
    verificarRol('gestor-udh'),
    getTotalEstudiantes
);

router.get(
    '/ultimos-estudiantes',
    authMiddleware,
    verificarRol('gestor-udh'),
    getUltimosEstudiantes
);

router.get(
    '/resumen-estudiantes',
    authMiddleware,
    verificarRol('gestor-udh'),
    getResumenEstudiantes
);
module.exports = router;