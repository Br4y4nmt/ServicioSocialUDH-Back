const {
    createFacultad: createFacultadService
} = require('./services/createFacultad.service');

const {
    getFacultades: getFacultadesService
} = require('./services/getFacultades.service');

const {
    updateFacultad: updateFacultadService
} = require('./services/updateFacultad.service');

const {
    deleteFacultad: deleteFacultadService
} = require('./services/deleteFacultad.service');

//CREAR FACULTAD
const createFacultad = async (req, res) => {
    const { nombre_facultad } = req.body;

    try {
        const nuevaFacultad = await createFacultadService(nombre_facultad);

        return res.status(201).json(nuevaFacultad);
    } catch (error) {
        console.error('Error al crear facultad:', error);

        return res.status(500).json({
            message: 'Error al crear facultad',
            error: error.message
        });
    }
};

//OBTENER FACULTADES
const getFacultades = async (req, res) => {
    try {
        const facultades = await getFacultadesService();

        return res.status(200).json(facultades);
    } catch (error) {
        console.error('Error al obtener facultades:', error);

        return res.status(500).json({
            message: 'Error al obtener facultades',
            error: error.message
        });
    }
};

//ACTUALIZAR FACULTAD
const updateFacultad = async (req, res) => {
    const { id_facultad } = req.params;
    const { nombre_facultad } = req.body;

    try {
        const facultad = await updateFacultadService(
            id_facultad,
            nombre_facultad
        );

        return res.status(200).json(facultad);
    } catch (error) {
        console.error('Error al actualizar facultad:', error);

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : 'Error al actualizar facultad',
            ...(error.statusCode ? {} : { error: error.message })
        });
    }
};

//ELIMINAR FACULTAD
const deleteFacultad = async (req, res) => {
    const { id_facultad } = req.params;

    try {
        const result = await deleteFacultadService(id_facultad);

        return res.status(200).json(result);
    } catch (error) {
        console.error('Error al eliminar facultad:', error);

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : 'Error al eliminar facultad',
            ...(error.statusCode ? {} : { error: error.message })
        });
    }
};
module.exports = {
    createFacultad,
    getFacultades,
    updateFacultad,
    deleteFacultad
};