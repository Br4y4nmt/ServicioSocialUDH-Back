const LaboresSociales = require('../../../../models/LaboresSociales');

const getLaboresByLinea = async (id_linea) => {
    return await LaboresSociales.findAll({
        where: {
            linea_accion_id: id_linea
        }
    });
};

module.exports = {
    getLaboresByLinea
};