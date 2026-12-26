const { incluirProgramas } = require('./pertinencia.service');
const LaboresSociales = require('../../../../models/LaboresSociales');

const getLaboresByLinea = async (id_linea) => {
    return await LaboresSociales.findAll({
        include: [incluirProgramas()],
        where: {
            linea_accion_id: id_linea
        }
    });
};

module.exports = {
    getLaboresByLinea
};