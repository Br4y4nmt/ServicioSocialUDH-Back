const LineaDeAccion = require('../../../../models/LineaDeAccion');

const getTotalLineasAccion = async () => {
    const total = await LineaDeAccion.count();

    return {
        total
    };
};

module.exports = {
    getTotalLineasAccion
};