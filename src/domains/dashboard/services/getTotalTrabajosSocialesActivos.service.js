const TrabajoSocialSeleccionado = require('../../../../models/TrabajoSocialSeleccionado');

const getTotalTrabajosSocialesActivos = async () => {
    const total = await TrabajoSocialSeleccionado.count({
        where: {
            estado_plan_labor_social: 'aceptado'
        }
    });

    return {
        total
    };
};

module.exports = {
    getTotalTrabajosSocialesActivos
};