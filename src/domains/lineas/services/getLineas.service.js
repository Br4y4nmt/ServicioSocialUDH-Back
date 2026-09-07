const LineaDeAccion = require('../../../../models/LineaDeAccion');
const LaboresSociales = require('../../../../models/LaboresSociales');

const getLineas = async () => {
    return await LineaDeAccion.findAll({
        include: {
            model: LaboresSociales,
            attributes: ['id_labores', 'nombre_labores']
        }
    });
};

module.exports = {
    getLineas
};