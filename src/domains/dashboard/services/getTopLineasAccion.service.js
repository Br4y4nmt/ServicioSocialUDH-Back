const { fn, col } = require('sequelize');
const TrabajoSocialSeleccionado = require('../../../../models/TrabajoSocialSeleccionado');
const LineaDeAccion = require('../../../../models/LineaDeAccion');

const getTopLineasAccion = async () => {
    const rows = await TrabajoSocialSeleccionado.findAll({
        attributes: [
            [col('lineaAccion.nombre_linea'), 'linea'],
            [
                fn(
                    'COUNT',
                    col('TrabajoSocialSeleccionado.id')
                ),
                'total'
            ]
        ],
        include: [
            {
                model: LineaDeAccion,
                as: 'lineaAccion',
                attributes: []
            }
        ],
        group: [
            'lineaAccion.id_linea',
            'lineaAccion.nombre_linea'
        ],
        order: [
            [
                fn(
                    'COUNT',
                    col('TrabajoSocialSeleccionado.id')
                ),
                'DESC'
            ]
        ],
        limit: 5,
        raw: true
    });

    return rows.map((r) => ({
        linea: r.linea,
        total: Number(r.total)
    }));
};

module.exports = {
    getTopLineasAccion
};