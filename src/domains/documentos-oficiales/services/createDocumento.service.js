const DocumentoOficial = require('../../../../models/DocumentoOficial');

const {
    corregirNombreArchivo
} = require('../utils/archivos.util');

const createDocumento = async ({
    titulo,
    estado,
    publicado,
    orden,
    archivo,
    usuarioId
}) => {
    if (!titulo || !titulo.trim() || !archivo) {
        const error = new Error(
            'Título y archivo PDF son obligatorios'
        );
        error.statusCode = 400;
        throw error;
    }

    if (!['VIGENTE', 'NO_VIGENTE'].includes(estado)) {
        const error = new Error('Estado no válido');
        error.statusCode = 400;
        throw error;
    }

    const ordenNumero = Number(orden);

    if (
        !Number.isInteger(ordenNumero) ||
        ordenNumero < 0
    ) {
        const error = new Error(
            'El orden debe ser un número entero válido'
        );
        error.statusCode = 400;
        throw error;
    }

    return await DocumentoOficial.create({
        titulo: titulo.trim(),
        nombre_original: corregirNombreArchivo(
            archivo.originalname
        ),
        nombre_archivo: archivo.filename,
        ruta_archivo: `/uploads/documentos/${archivo.filename}`,
        tipo: 'PDF',
        mime_type: archivo.mimetype,
        tamano_bytes: archivo.size,
        estado,
        publicado:
            String(publicado).toLowerCase() === 'true' ||
            String(publicado) === '1',
        orden: ordenNumero,
        usuario_carga_id: usuarioId
    });
};

module.exports = {
    createDocumento
};