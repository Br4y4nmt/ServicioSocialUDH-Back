const fs = require('fs/promises');
const path = require('path');

const TrabajoSocialSeleccionado = require(
    '../../../../models/TrabajoSocialSeleccionado'
);


const crearError = (status, message) => {
    const error = new Error(message);
    error.status = status;
    return error;
};

const obtenerDocumentoCartaAceptacion = async (
    id
) => {
    const esMiembro = id.includes('_');

    let rutaPDF;

    if (esMiembro) {
        const nombreArchivo =
            `carta_aceptacion_${id}.pdf`;

        rutaPDF = path.join(
            __dirname,
            '../../../../uploads/cartas_aceptacion',
            nombreArchivo
        );
    } else {
        const trabajo =
            await TrabajoSocialSeleccionado.findByPk(
                id
            );

        if (
            !trabajo ||
            !trabajo.carta_aceptacion_pdf
        ) {
            throw crearError(
                404,
                'Archivo no encontrado para este trabajo social'
            );
        }

        rutaPDF = path.join(
            __dirname,
            '../../../../uploads/cartas_aceptacion',
            trabajo.carta_aceptacion_pdf
        );
    }

    try {
        await fs.access(rutaPDF);
    } catch {
        throw crearError(
            404,
            'Archivo PDF no existe en el servidor'
        );
    }

    return rutaPDF;
};

module.exports = {
    obtenerDocumentoCartaAceptacion
};