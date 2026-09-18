const LaboresSociales = require('../../../../models/LaboresSociales');

const updateLabor = async (id_labores, nombre_labores, linea_id) => {
    const labor = await LaboresSociales.findByPk(id_labores);

    if (!labor) {
        const error = new Error('Labor social no encontrada');
        error.statusCode = 404;
        throw error;
    }

    await labor.update({
        nombre_labores,
        linea_accion_id: linea_id
    });

    return labor;
};

module.exports = {
    updateLabor
};