const LaboresSociales = require('../../../../models/LaboresSociales');

const { guardarPertinencia } = require('./pertinencia.service');
const { validarLimites } = require('./limites.service');

const updateLabor = async (id_labores, nombre_labores, linea_id, max_integrantes, anterior, min_integrantes, minAnterior, pertinencia) => {
    return LaboresSociales.sequelize.transaction(async transaction => {
        const labor = await LaboresSociales.findByPk(id_labores, { transaction, lock: transaction.LOCK.UPDATE });
        if (!labor) throw Object.assign(new Error('Servicio social no encontrado.'), { statusCode: 404 });
        if ((anterior !== undefined && anterior !== labor.max_integrantes) ||
            (minAnterior !== undefined && minAnterior !== labor.min_integrantes)) {
            throw Object.assign(new Error('Los límites cambiaron. Actualiza la lista antes de guardar.'), { statusCode: 409 });
        }
        validarLimites(min_integrantes === undefined ? labor.min_integrantes : min_integrantes,
            max_integrantes === undefined ? labor.max_integrantes : max_integrantes);
        const cambios = {};
        if (min_integrantes !== undefined) cambios.min_integrantes = min_integrantes;
        if (nombre_labores !== undefined) cambios.nombre_labores = nombre_labores;
        if (linea_id !== undefined) cambios.linea_accion_id = linea_id;
        if (max_integrantes !== undefined) cambios.max_integrantes = max_integrantes;
        await labor.update(cambios, { transaction });
        await guardarPertinencia(labor, pertinencia, transaction);
        return labor;
    });
};

module.exports = {
    updateLabor
};
