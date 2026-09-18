const {
    CartaTermino,
    IntegranteGrupo
} = require(
    '../../../../models'
);

const getCartasGrupo = async (
    trabajoId
) => {
    const idTrabajo =
        Number(trabajoId);

    if (
        !Number.isInteger(
            idTrabajo
        ) ||
        idTrabajo <= 0
    ) {
        const error =
            new Error(
                'trabajo_id inválido'
            );

        error.statusCode = 400;

        throw error;
    }

    const [
        cartas,
        integrantes
    ] = await Promise.all([
        CartaTermino.findAll({
            where: {
                trabajo_id:
                    idTrabajo
            },
            attributes: [
                'nombre_archivo_pdf',
                'codigo_universitario'
            ]
        }),

        IntegranteGrupo.findAll({
            where: {
                trabajo_social_id:
                    idTrabajo
            },
            attributes: [
                'correo_institucional',
                'nombre_completo'
            ]
        })
    ]);

    const nombrePorCodigo = {};

    for (
        const integrante
        of integrantes
    ) {
        const codigo =
            String(
                integrante
                    .correo_institucional ||
                ''
            )
                .split('@')[0]
                ?.trim();

        if (codigo) {
            nombrePorCodigo[codigo] =
                integrante
                    .nombre_completo ||
                null;
        }
    }

    return cartas.map(
        carta => {
            const codigo =
                String(
                    carta
                        .codigo_universitario ||
                    ''
                ).trim();

            return {
                nombre_archivo_pdf:
                    carta
                        .nombre_archivo_pdf,

                codigo_universitario:
                    codigo,

                nombre_completo:
                    nombrePorCodigo[
                        codigo
                    ] || null
            };
        }
    );
};

module.exports = {
    getCartasGrupo
};