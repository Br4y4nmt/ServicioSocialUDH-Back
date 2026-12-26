const express = require('express');

const {
    impersonateMaster,
    getRegistroConfig,
    updateRegistroConfig,
    getInicioServicioSocial,
    updateInicioServicioSocial,
    getInicioServicioSocialAlumno,
    getSubidaPlanServicioSocial,
    updateSubidaPlanServicioSocial,
    getSubidaPlanServicioSocialAlumno
} = require('./controller');

const authMiddleware = require('../../../middlewares/authMiddleware');
const verificarRol = require('../../../middlewares/verificarRol');

const router = express.Router();

router.post(
    '/impersonate-master',
    impersonateMaster
);

router.get(
    '/registro',
    authMiddleware,
    verificarRol('gestor-udh'),
    getRegistroConfig
);

router.put(
    '/registro',
    authMiddleware,
    verificarRol('gestor-udh'),
    updateRegistroConfig
);

router.get(
    '/inicio-servicio-social',
    authMiddleware,
    verificarRol('gestor-udh'),
    getInicioServicioSocial
);

router.put(
    '/inicio-servicio-social',
    authMiddleware,
    verificarRol('gestor-udh'),
    updateInicioServicioSocial
);

router.get(
    '/inicio-servicio-social/alumno',
    authMiddleware,
    verificarRol('alumno'),
    getInicioServicioSocialAlumno
);

router.get(
    '/subida-plan-servicio-social',
    authMiddleware,
    verificarRol('gestor-udh'),
    getSubidaPlanServicioSocial
);

router.put(
    '/subida-plan-servicio-social',
    authMiddleware,
    verificarRol('gestor-udh'),
    updateSubidaPlanServicioSocial
);

router.get(
    '/subida-plan-servicio-social/alumno',
    authMiddleware,
    verificarRol('alumno'),
    getSubidaPlanServicioSocialAlumno
);

const { auditarArchivos } = require('./services/auditarArchivos');

router.get('/archivos', authMiddleware, verificarRol('gestor-udh'), async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    try {
        res.json(await auditarArchivos());
    } catch (error) {
        console.error('Auditoría de archivos incompleta', error.original?.code || error.name);
        res.status(503).json({ message: 'No se pudieron verificar todas las referencias. Reintenta el análisis.' });
    }
});

module.exports = router;
