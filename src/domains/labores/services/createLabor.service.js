const LaboresSociales = require('../../../../models/LaboresSociales');

const createLabor = async (nombre_labores, linea_id) => {
    const nuevaLabor = await LaboresSociales.create({
        nombre_labores,
        linea_accion_id: linea_id
    });

    return nuevaLabor;
};

module.exports = {
    createLabor
};