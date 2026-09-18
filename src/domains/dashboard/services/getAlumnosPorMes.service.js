const { fn, col, Op } = require('sequelize');
const TrabajoSocialSeleccionado = require('../../../../models/TrabajoSocialSeleccionado');

const getAlumnosPorMes = async () => {
    const hoy = new Date();
    const fechaInicio = new Date(
        hoy.getFullYear(),
        hoy.getMonth() - 5,
        1
    );

    const rows = await TrabajoSocialSeleccionado.findAll({
        attributes: [
            [fn('YEAR', col('createdAt')), 'anio'],
            [fn('MONTH', col('createdAt')), 'mes'],
            [fn('COUNT', col('id')), 'total']
        ],
        where: {
            estado_plan_labor_social: 'aceptado',
            createdAt: {
                [Op.gte]: fechaInicio
            }
        },
        group: [
            fn('YEAR', col('createdAt')),
            fn('MONTH', col('createdAt'))
        ],
        order: [
            [fn('YEAR', col('createdAt')), 'ASC'],
            [fn('MONTH', col('createdAt')), 'ASC']
        ],
        raw: true
    });

    return rows.map((r) => ({
        anio: Number(r.anio),
        mes: Number(r.mes),
        total: Number(r.total)
    }));
};

module.exports = {
    getAlumnosPorMes
};