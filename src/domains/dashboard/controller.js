const {
    getEstudiantesPorPrograma: getEstudiantesPorProgramaService
} = require('./services/getEstudiantesPorPrograma.service');

const {
    getTotalTrabajosSocialesActivos: getTotalTrabajosSocialesActivosService
} = require('./services/getTotalTrabajosSocialesActivos.service');

const {
    getTotalCertificadosFinales: getTotalCertificadosFinalesService
} = require('./services/getTotalCertificadosFinales.service');

const {
    getTotalLineasAccion: getTotalLineasAccionService
} = require('./services/getTotalLineasAccion.service');

const {
    getAlumnosPorMes: getAlumnosPorMesService
} = require('./services/getAlumnosPorMes.service');

const {
    getEstudiantesPorFacultad: getEstudiantesPorFacultadService
} = require('./services/getEstudiantesPorFacultad.service');

const {
    getTopProgramas: getTopProgramasService
} = require('./services/getTopProgramas.service');

const {
    getTopLineasAccion: getTopLineasAccionService
} = require('./services/getTopLineasAccion.service');

const {
    getTotalEstudiantes: getTotalEstudiantesService
} = require('./services/getTotalEstudiantes.service');

const {
    getUltimosEstudiantes: getUltimosEstudiantesService
} = require('./services/getUltimosEstudiantes.service');

const {
    getResumenEstudiantes: getResumenEstudiantesService
} = require('./services/getResumenEstudiantes.service');

//ESTUDIANTES POR PROGRAMA
const getEstudiantesPorPrograma = async (req, res) => {
    try {
        const resultado = await getEstudiantesPorProgramaService();

        return res.status(200).json(resultado);
    } catch (error) {
        console.error('Error estudiantes por programa:', error);

        return res.status(500).json({
            message: 'Error al obtener estudiantes por programa'
        });
    }
};

//TOTAL DE TRABAJOS SOCIALES ACTIVOS
const getTotalTrabajosSocialesActivos = async (req, res) => {
    try {
        const result = await getTotalTrabajosSocialesActivosService();

        return res.status(200).json(result);
    } catch (error) {
        console.error(
            'Error total trabajos sociales activos:',
            error
        );

        return res.status(500).json({
            message: 'Error al obtener total de trabajos sociales activos'
        });
    }
};

//TOTAL DE CERTIFICADOS FINALES
const getTotalCertificadosFinales = async (req, res) => {
    try {
        const result = await getTotalCertificadosFinalesService();

        return res.status(200).json(result);
    } catch (error) {
        console.error(
            'Error total certificados finales:',
            error
        );

        return res.status(500).json({
            message: 'Error al obtener total de certificados finales'
        });
    }
};

//TOTAL LINEAS DE ACCION
const getTotalLineasAccion = async (req, res) => {
    try {
        const result = await getTotalLineasAccionService();

        return res.status(200).json(result);
    } catch (error) {
        console.error('Error total líneas de acción:', error);

        return res.status(500).json({
            message: 'Error al obtener total de líneas de acción'
        });
    }
};

//ALUMNOS POR MES
const getAlumnosPorMes = async (req, res) => {
    try {
        const resultado = await getAlumnosPorMesService();

        return res.status(200).json(resultado);
    } catch (error) {
        console.error('Error alumnos por mes:', error);

        return res.status(500).json({
            message: 'Error al obtener alumnos por mes'
        });
    }
};

//ESTUDIANTES POR FACULTAD
const getEstudiantesPorFacultad = async (req, res) => {
    try {
        const resultado = await getEstudiantesPorFacultadService();

        return res.status(200).json(resultado);
    } catch (error) {
        console.error('Error estudiantes por facultad:', error);

        return res.status(500).json({
            message: 'Error al obtener estudiantes por facultad'
        });
    }
};

//TOP PROGRAMAS
const getTopProgramas = async (req, res) => {
    try {
        const resultado = await getTopProgramasService();

        return res.status(200).json(resultado);
    } catch (error) {
        console.error('Error top programas:', error);

        return res.status(500).json({
            message: 'Error al obtener top de programas'
        });
    }
};

//TOP LINAS DE ACCION
const getTopLineasAccion = async (req, res) => {
    try {
        const resultado = await getTopLineasAccionService();

        return res.status(200).json(resultado);
    } catch (error) {
        console.error('Error top líneas de acción:', error);

        return res.status(500).json({
            message: 'Error al obtener ranking de líneas de acción'
        });
    }
};

//TOTAL DE ESTUDIANTE
const getTotalEstudiantes = async (req, res) => {
    try {
        const result = await getTotalEstudiantesService();

        return res.status(200).json(result);
    } catch (error) {
        console.log('Error total estudiantes:', error);

        return res.status(500).json({
            message: 'Error al obtener total de estudiantes'
        });
    }
};

//ULTIMOS ESTUDIANTES
const getUltimosEstudiantes = async (req, res) => {
    try {
        const resultado = await getUltimosEstudiantesService();

        return res.status(200).json(resultado);
    } catch (error) {
        console.error(
            'Error obteniendo últimos estudiantes:',
            error
        );

        return res.status(500).json({
            message: 'Error al obtener últimos estudiantes'
        });
    }
};

//RESUMEN ESTUDIANTES
const getResumenEstudiantes = async (req, res) => {
    try {
        const resultado = await getResumenEstudiantesService();

        return res.status(200).json(resultado);
    } catch (error) {
        console.error('Error resumen estudiantes:', error);

        return res.status(500).json({
            message: 'Error al obtener resumen de estudiantes'
        });
    }
};

module.exports = {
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
};