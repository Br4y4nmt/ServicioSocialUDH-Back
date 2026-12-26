const { TOPE } = require('./services/limites.service');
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

function clasificacion(req) {
    const { tipo_pertinencia, programas } = req.body;
    if (tipo_pertinencia === undefined && programas === undefined) return;
    if (req.userRole !== 'gestor-udh' || req.method === 'PATCH') {
        throw Object.assign(new Error('Solo el gestor puede clasificar al crear o editar el servicio.'), { statusCode: 403 });
    }
    return { tipo: tipo_pertinencia, programas };
}

//CREAR LABOR SOCIAL UNIVERSITARIO
const createLabor = async (req, res) => {
    const { nombre_labores, linea_id } = req.body;

    try {
        const nuevaLabor = await createLaborService(
            nombre_labores,
            linea_id,
            req.userRole === 'gestor-udh' ? req.body.max_integrantes : TOPE,
            req.userRole === 'gestor-udh' ? req.body.min_integrantes : 2,
            clasificacion(req)
        );

        return res.status(201).json(nuevaLabor);
    } catch (error) {
        if (error.statusCode) return res.status(error.statusCode).json({ message: error.message });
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
    if (req.userRole !== 'gestor-udh' && (req.body.max_integrantes !== undefined || req.body.min_integrantes !== undefined)) {
        return res.status(403).json({ message: 'Solo el gestor puede configurar los límites.' });
    }
    const soloLimites = req.method === 'PATCH';
    if (soloLimites && (!Number.isInteger(req.body.max_integrantes) || !Number.isInteger(req.body.min_integrantes))) {
        return res.status(400).json({ message: 'Ingresa el mínimo y el máximo.' });
    }

    try {
        const labor = await updateLaborService(
            id_labores,
            soloLimites ? undefined : nombre_labores,
            soloLimites ? undefined : linea_id,
            req.body.max_integrantes,
            req.body.max_anterior,
            req.body.min_integrantes,
            req.body.min_anterior,
            clasificacion(req)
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
