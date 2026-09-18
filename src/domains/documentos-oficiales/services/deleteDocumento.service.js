const DocumentoOficial = require('../../../../models/DocumentoOficial');

const {
    eliminarArchivoGuardado
} = require('../utils/archivos.util');

const deleteDocumento = async (id) => {
    const documento = await DocumentoOficial.findByPk(id);

    if (!documento) {
        const error = new Error(
            'Documento oficial no encontrado'
        );
        error.statusCode = 404;
        throw error;
    }

    if (documento.publicado) {
        const error = new Error(
            'Primero debes ocultar el documento antes de eliminarlo'
        );
        error.statusCode = 400;
        throw error;
    }

    const rutaArchivo = documento.ruta_archivo;

    await documento.destroy();
    await eliminarArchivoGuardado(rutaArchivo);

    return {
        message: 'Documento oficial eliminado correctamente'
    };
};

module.exports = {
    deleteDocumento
};