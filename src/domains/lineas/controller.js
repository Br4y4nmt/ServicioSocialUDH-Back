const {
    createLinea: createLineaService
} = require('./services/createLinea.service');

const {
    getLineas: getLineasService
} = require('./services/getLineas.service');

const {
    updateLinea: updateLineaService
} = require('./services/updateLinea.service');

const {
    deleteLinea: deleteLineaService
} = require('./services/deleteLinea.service');

//CREAR LINEA DE ACCION
const createLinea = async (req, res) => {
    const { nombre_linea } = req.body;

    try {
        const nuevaLinea = await createLineaService(nombre_linea);

        return res.status(201).json(nuevaLinea);
    } catch (error) {
        console.error('Error al crear la línea de acción:', error);

        return res.status(500).json({
            message: 'Error al crear la línea de acción',
            error: error.message
        });
    }
};

//OBTENER LINEAS DE ACCION
const getLineas = async (req, res) => {
    try {
        const lineas = await getLineasService();

        return res.status(200).json(lineas);
    } catch (error) {
        console.error('Error al obtener líneas de acción:', error);

        return res.status(500).json({
            message: 'Error al obtener líneas de acción',
            error: error.message
        });
    }
};

//ACTUALIZAR LINEA DE ACCION
const updateLinea = async (req, res) => {
    const { id_linea } = req.params;
    const { nombre_linea } = req.body;

    try {
        const linea = await updateLineaService(
            id_linea,
            nombre_linea
        );

        return res.status(200).json(linea);
    } catch (error) {
        console.error('Error al actualizar la línea de acción:', error);

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : 'Error al actualizar la línea de acción',
            ...(error.statusCode ? {} : { error: error.message })
        });
    }
};

//ELIMINAR LINEA DE ACCION
const deleteLinea = async (req, res) => {
    const { id_linea } = req.params;

    try {
        const result = await deleteLineaService(id_linea);

        return res.status(200).json(result);
    } catch (error) {
        console.error('Error al eliminar la línea de acción:', error);

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : 'Error al eliminar la línea de acción',
            ...(error.statusCode ? {} : { error: error.message })
        });
    }
};

module.exports = {
    createLinea,
    getLineas,
    updateLinea,
    deleteLinea
};