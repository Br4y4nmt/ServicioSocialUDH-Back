const CartaAceptacion = require(
    '../../../../models/CartaAceptacion'
);

const IntegranteGrupo = require(
    '../../../../models/IntegranteGrupo'
);

const getCartasGrupo = async (
    trabajoIdParam
) => {
    const trabajoId = Number(
        trabajoIdParam
    );

    if (
        !Number.isInteger(trabajoId) ||
        trabajoId <= 0
    ) {
        const error = new Error(
            'trabajo_id inválido'
        );

        error.statusCode = 400;
        throw error;
    }

    const [
        cartas,
        integrantes
    ] = await Promise.all([
        CartaAceptacion.findAll({
            where: {
                trabajo_id: trabajoId
            },
            attributes: [
                'nombre_archivo_pdf',
                'codigo_universitario'
            ]
        }),

        IntegranteGrupo.findAll({
            where: {
                trabajo_social_id:
                    trabajoId
            },
            attributes: [
                'codigo',
                'nombre_completo'
            ]
        })
    ]);

    const nombrePorCodigo = {};

    for (
        const integrante of integrantes
    ) {
        const codigo = String(
            integrante.codigo || ''
        ).trim();

        if (codigo) {
            nombrePorCodigo[codigo] =
                integrante.nombre_completo;
        }
    }

    const resultado = cartas.map(
        (carta) => ({
            nombre_archivo_pdf:
                carta.nombre_archivo_pdf,

            codigo_universitario:
                carta.codigo_universitario,

            nombre_completo:
                nombrePorCodigo[
                    carta.codigo_universitario
                ] || null
        })
    );

    return resultado;
};

module.exports = {
    getCartasGrupo
};