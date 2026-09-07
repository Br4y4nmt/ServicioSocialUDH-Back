const {
    createLabor: createLaborService
} = require('./services/createLabor.service');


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

module.exports = {
    createLabor
};