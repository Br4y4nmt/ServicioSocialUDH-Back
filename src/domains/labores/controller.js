const {
    createLabor: createLaborService
} = require('./services/createLabor.service');

const {
    updateLabor: updateLaborService
} = require('./services/updateLabor.service');

const {
    deleteLabor: deleteLaborService
} = require('./services/deleteLabor.service');

const {
    getLabores: getLaboresService
} = require('./services/getLabores.service');

const {
    getLaboresByLinea: getLaboresByLineaService
} = require('./services/getLaboresByLinea.service');

//CREAR LABOR SOCIAL UNIVERSITARIO
const createLabor = async (req, res) => {
    const { nombre_labores, linea_id } = req.body;

    try {
        const nuevaLabor = await createLaborService(
            nombre_labores,
            linea_id
        );

        return res.status(201).json(nuevaLabor);
    } catch (error) {
        console.error('Error al crear la labor social:', error);

        return res.status(500).json({
            message: 'Error al crear la labor social',
            error: error.message
        });
    }
};

//ACTUALIZAR LABOR SOCIAL UNIVERSITARIO
const updateLabor = async (req, res) => {
    const { id_labores } = req.params;
    const { nombre_labores, linea_id } = req.body;

    try {
        const labor = await updateLaborService(
            id_labores,
            nombre_labores,
            linea_id
        );

        return res.status(200).json(labor);
    } catch (error) {
        console.error('Error al actualizar la labor social:', error);

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : 'Error al actualizar la labor social',
            ...(error.statusCode ? {} : { error: error.message })
        });
    }
};

//ELIMIAR LABOR SOCIAL
const deleteLabor = async (req, res) => {
    const { id_labores } = req.params;

    try {
        const result = await deleteLaborService(id_labores);

        return res.status(200).json(result);
    } catch (error) {
        console.error('Error al eliminar la labor social:', error);

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : 'Error al eliminar la labor social',
            ...(error.statusCode ? {} : { error: error.message })
        });
    }
};

//MOSTRAR LABORES SOCIALES
const getLabores = async (req, res) => {
    try {
        const labores = await getLaboresService();

        return res.status(200).json(labores);
    } catch (error) {
        console.error('Error al obtener labores sociales:', error);

        return res.status(500).json({
            message: 'Error al obtener labores sociales',
            error: error.message
        });
    }
};

//LOBRES POR LINEA DE ACCION
const getLaboresByLinea = async (req, res) => {
    const { id_linea } = req.params;

    try {
        const labores = await getLaboresByLineaService(id_linea);

        return res.status(200).json(labores);
    } catch (error) {
        console.error(
            'Error al obtener labores por línea de acción:',
            error
        );

        return res.status(500).json({
            error: 'Error al obtener labores'
        });
    }
};


module.exports = {
    createLabor,
    updateLabor,
    deleteLabor,
    getLabores,
    getLaboresByLinea
};