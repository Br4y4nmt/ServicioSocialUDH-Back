const LaboresSociales = require('../../../../models/LaboresSociales');

const { guardarPertinencia } = require('./pertinencia.service');
const { validarLimites } = require('./limites.service');

const createLabor = async (nombre_labores, linea_id, max_integrantes, min_integrantes, pertinencia) => {
    return LaboresSociales.sequelize.transaction(async transaction => {
        validarLimites(min_integrantes, max_integrantes);
        const labor = await LaboresSociales.create({
            nombre_labores, linea_accion_id: linea_id, min_integrantes, max_integrantes
        }, { transaction });
        await guardarPertinencia(labor, pertinencia, transaction);
        return labor;
    });
};

module.exports = {
    createLabor
};
