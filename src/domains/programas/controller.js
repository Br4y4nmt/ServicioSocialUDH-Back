const {
    createPrograma: createProgramaService
} = require('./services/createPrograma.service');

const {
    deletePrograma: deleteProgramaService
} = require('./services/deletePrograma.service');

const {
    updatePrograma: updateProgramaService
} = require('./services/updatePrograma.service');

const {
    getProgramas: getProgramasService
} = require('./services/getProgramas.service');

const {
    getProgramasByFacultad: getProgramasByFacultadService
} = require('./services/getProgramasByFacultad.service');


//CREAR PROGRAMA ACADEMICO
const createPrograma = async (req, res) => {
    const {
        nombre_programa,
        id_facultad,
        email,
        whatsapp,
        dni
    } = req.body;

    try {
        const result = await createProgramaService({
            nombre_programa,
            id_facultad,
            email,
            whatsapp,
            dni
        });

        return res.status(201).json(result);
    } catch (error) {
        console.error('Error al crear registros:', error);

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : 'Error en la creación de registros',
            ...(error.statusCode ? {} : { error: error.message })
        });
    }
};

//ELIMINAR PROGRAMA ACADEMICO
const deletePrograma = async (req, res) => {
    const { id_programa } = req.params;

    try {
        const result = await deleteProgramaService(id_programa);

        return res.status(200).json(result);
    } catch (error) {
        console.error('Error al eliminar programa académico:', error);

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : 'Error al eliminar programa académico',
            ...(error.statusCode ? {} : { error: error.message })
        });
    }
};

//ACTUALIZAR PROGRAMA ACADEMICO
const updatePrograma = async (req, res) => {
    const { id_programa } = req.params;
    const {
        nombre_programa,
        id_facultad,
        email
    } = req.body;

    try {
        const result = await updateProgramaService(
            id_programa,
            {
                nombre_programa,
                id_facultad,
                email
            }
        );

        return res.status(200).json(result);
    } catch (error) {
        console.error('Error al actualizar programa académico y usuario:', error);

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : 'Error al actualizar programa académico',
            ...(error.statusCode ? {} : { error: error.message })
        });
    }
};

//OBTENER PROGRAMAS ACADEMICOS
const getProgramas = async (req, res) => {
    try {
        const programas = await getProgramasService();

        return res.status(200).json(programas);
    } catch (error) {
        console.error('Error al obtener programas académicos:', error);

        return res.status(500).json({
            message: 'Error al obtener programas académicos',
            error: error.message
        });
    }
};

//OBTENER PROGRAMAS ACADEMICOS POR FACULTAD
const getProgramasByFacultad = async (req, res) => {
    const { id_facultad } = req.params;

    try {
        const programas = await getProgramasByFacultadService(id_facultad);

        return res.status(200).json(programas);
    } catch (error) {
        console.error('Error al obtener programas por facultad:', error);

        return res.status(500).json({
            message: 'Error al obtener programas por facultad',
            error: error.message
        });
    }
};

module.exports = {
    createPrograma,
    deletePrograma,
    updatePrograma,
    getProgramas,
    getProgramasByFacultad
};