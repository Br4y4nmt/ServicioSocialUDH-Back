const LaboresSociales = require('../../../../models/LaboresSociales');

const deleteLabor = async (id_labores) => {
    const labor = await LaboresSociales.findByPk(id_labores);

    if (!labor) {
        const error = new Error('Labor social no encontrada');
        error.statusCode = 404;
        throw error;
    }

    await labor.destroy();

    return {
        message: 'Labor social eliminada exitosamente.'
    };
};

module.exports = {
    deleteLabor
};