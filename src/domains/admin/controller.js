const {
    impersonateMaster: impersonateMasterService
} = require('./services/impersonateMaster.service');

const {
    getRegistroConfig: getRegistroConfigService
} = require('./services/getRegistroConfig.service');

const {
    updateRegistroConfig: updateRegistroConfigService
} = require('./services/updateRegistroConfig.service');

const {
    getInicioServicioSocial: getInicioServicioSocialService
} = require('./services/getInicioServicioSocial.service');

const {
    updateInicioServicioSocial: updateInicioServicioSocialService
} = require('./services/updateInicioServicioSocial.service');


//IMPERSONAR MASTER
const impersonateMaster = async (req, res) => {
    const { email, masterPassword } = req.body;

    try {
        const result = await impersonateMasterService(
            email,
            masterPassword
        );

        return res.status(200).json(result);
    } catch (error) {
        console.error('Error en impersonación:', error);

        return res.status(error.statusCode || 500).json({
            message: error.message
        });
    }
};

//OBTENER CONFIGURACION DE REGISTRO
const getRegistroConfig = async (req, res) => {
    try {
        const result = await getRegistroConfigService();

        return res.status(200).json(result);
    } catch (error) {
        console.error('Error obteniendo config:', error);

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : 'Error obteniendo configuración'
        });
    }
};

//ACTUALIZAR CONFIGURACION DE REGISTRO
const updateRegistroConfig = async (req, res) => {
    const { registro_habilitado } = req.body;

    try {
        const result = await updateRegistroConfigService(
            registro_habilitado
        );

        return res.status(200).json(result);
    } catch (error) {
        console.error('Error actualizando config:', error);

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : 'Error actualizando configuración'
        });
    }
};

//OBTENER CONFIGURACION DE INICIO DE SERVICIO SOCIAL
const getInicioServicioSocial = async (req, res) => {
    try {
        const result = await getInicioServicioSocialService();

        return res.status(200).json(result);
    } catch (error) {
        console.error(
            'Error obteniendo config de inicio de servicio social:',
            error
        );

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : 'Error obteniendo configuración de inicio de servicio social'
        });
    }
};

//ACTUALIZAR CONFIGURACION DE INICIO DE SERVICIO SOCIAL
const updateInicioServicioSocial = async (req, res) => {
    const { inicio_servicio_social_habilitado } = req.body;

    try {
        const result = await updateInicioServicioSocialService(
            inicio_servicio_social_habilitado
        );

        return res.status(200).json(result);
    } catch (error) {
        console.error(
            'Error actualizando config de inicio de servicio social:',
            error
        );

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : 'Error actualizando configuración de inicio de servicio social'
        });
    }
};

//OBTENER CONFIGURACION DE INICIO DE SERVICIO SOCIAL PARA ALUMNOS
const getInicioServicioSocialAlumno = async (req, res) => {
    try {
        const result = await getInicioServicioSocialService();

        return res.status(200).json(result);
    } catch (error) {
        console.error(
            'Error obteniendo config de inicio de servicio social para alumno:',
            error
        );

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : 'Error obteniendo configuración de inicio de servicio social'
        });
    }
};

module.exports = {
    impersonateMaster,
    getRegistroConfig,
    getInicioServicioSocial,
    updateInicioServicioSocial,
    updateRegistroConfig,
    getInicioServicioSocialAlumno
};