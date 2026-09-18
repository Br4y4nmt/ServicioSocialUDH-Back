const DocumentoOficial = require('../../../../models/DocumentoOficial');

const {
    corregirNombreArchivo,
    eliminarArchivoGuardado
} = require('../utils/archivos.util');

const updateDocumento = async (
    id,
    {
        titulo,
        estado,
        publicado,
        orden,
        archivo
    }
) => {
    const documento = await DocumentoOficial.findByPk(id);

    if (!documento) {
        const error = new Error(
            'Documento oficial no encontrado'
        );
        error.statusCode = 404;
        throw error;
    }

    if (!titulo || !titulo.trim()) {
        const error = new Error(
            'El título del documento es obligatorio'
        );
        error.statusCode = 400;
        throw error;
    }

    if (
        estado &&
        !['VIGENTE', 'NO_VIGENTE'].includes(estado)
    ) {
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

    const publicadoBoolean =
        String(publicado).toLowerCase() === 'true' ||
        String(publicado) === '1';

    const rutaArchivoAnterior =
        documento.ruta_archivo;

    documento.titulo = titulo.trim();
    documento.estado = estado || documento.estado;
    documento.publicado = publicadoBoolean;
    documento.orden = ordenNumero;

    if (archivo) {
        documento.nombre_original = corregirNombreArchivo(
            archivo.originalname
        );

        documento.nombre_archivo = archivo.filename;
        documento.ruta_archivo =
            `/uploads/documentos/${archivo.filename}`;
        documento.tipo = 'PDF';
        documento.mime_type = archivo.mimetype;
        documento.tamano_bytes = archivo.size;
    }

    await documento.save();

    if (
        archivo &&
        rutaArchivoAnterior &&
        rutaArchivoAnterior !== documento.ruta_archivo
    ) {
        await eliminarArchivoGuardado(
            rutaArchivoAnterior
        );
    }

    return documento;
};

module.exports = {
    updateDocumento
};