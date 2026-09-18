const LaboresSociales = require('../../../../models/LaboresSociales');
const LineaDeAccion = require('../../../../models/LineaDeAccion');

const getLabores = async () => {
    return await LaboresSociales.findAll({
        include: {
            model: LineaDeAccion,
            as: 'LineaAccion',
            attributes: ['nombre_linea']
        }
    });
};

module.exports = {
    getLabores
};