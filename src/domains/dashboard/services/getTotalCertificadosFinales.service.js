const { Op, fn, col } = require('sequelize');

const TrabajoSocialSeleccionado = require('../../../../models/TrabajoSocialSeleccionado');
const IntegranteGrupo = require('../../../../models/IntegranteGrupo');

const getTotalCertificadosFinales = async () => {
    const trabajos = await TrabajoSocialSeleccionado.findAll({
        where: {
            certificado_final: {
                [Op.ne]: null
            },
            estado_informe_final: 'aprobado'
        },
        attributes: [
            'id',
            'tipo_servicio_social'
        ],
        raw: true
    });

    if (!trabajos.length) {
        return {
            total: 0
        };
    }

    const trabajosIndividuales = trabajos.filter(
        (t) => t.tipo_servicio_social === 'individual'
    );

    const trabajosGrupales = trabajos.filter(
        (t) => t.tipo_servicio_social === 'grupal'
    );

    const idsGrupales = trabajosGrupales.map(
        (t) => t.id
    );

    let totalIntegrantesGrupales = 0;

    if (idsGrupales.length > 0) {
        const integrantes = await IntegranteGrupo.findAll({
            attributes: [
                'trabajo_social_id',
                [
                    fn(
                        'COUNT',
                        col('id_integrante')
                    ),
                    'total'
                ]
            ],
            where: {
                trabajo_social_id: idsGrupales
            },
            group: [
                'trabajo_social_id'
            ],
            raw: true
        });

        totalIntegrantesGrupales = integrantes.reduce(
            (sum, item) => sum + Number(item.total || 0),
            0
        );
    }

    const totalIndividuales = trabajosIndividuales.length;
    const totalTitularesGrupales = trabajosGrupales.length;

    const total =
        totalIndividuales +
        totalTitularesGrupales +
        totalIntegrantesGrupales;

    return {
        total
    };
};

module.exports = {
    getTotalCertificadosFinales
};