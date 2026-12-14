const {
    getDocumentos: getDocumentosService
} = require('./services/getDocumentos.service');

const {
    getDocumentosAdmin: getDocumentosAdminService
} = require('./services/getDocumentosAdmin.service');

const {
    createDocumento: createDocumentoService
} = require('./services/createDocumento.service');

const {
    eliminarArchivo
} = require('./utils/archivos.util');

const {
    updateDocumento: updateDocumentoService
} = require('./services/updateDocumento.service');

const {
    deleteDocumento: deleteDocumentoService
} = require('./services/deleteDocumento.service');


const { getReglamentosPublicos } = require('./services/getReglamentosPublicos.service');

async function listarReglamentosPublicos(req, res) {
    try {
        return res.json(await getReglamentosPublicos());
    } catch (error) {
        console.error('Error al consultar reglamentos públicos:', error);
        return res.status(500).json({ message: 'No se pudieron consultar los reglamentos.' });
    }
}

//LISTAR DOCUMENTOS OFICIALES
const getDocumentos = async (req, res) => {
    try {
        const documentos = await getDocumentosService();

        return res.status(200).json(documentos);
    } catch (error) {
        console.error(
            'Error al obtener documentos oficiales:',
            error
        );

        return res.status(500).json({
            message: 'Error interno al obtener documentos oficiales',
            error: error.message
        });
    }
};

//LISTAR DOCUMENTOS OFICIALES ADMIN
const getDocumentosAdmin = async (req, res) => {
    try {
        const documentos = await getDocumentosAdminService();

        return res.status(200).json(documentos);
    } catch (error) {
        console.error(
            'Error al obtener documentos oficiales:',
            error
        );

        return res.status(500).json({
            message: 'Error interno al obtener documentos oficiales',
            error: error.message
        });
    }
};

//CREAR DOCUMENTO
const createDocumento = async (req, res) => {
    try {
        const {
            titulo,
            estado = 'VIGENTE',
            publicado = 'true',
            orden = 0
        } = req.body;

        const documento = await createDocumentoService({
            titulo,
            estado,
            publicado,
            orden,
            archivo: req.file,
            usuarioId: req.user.id
        });

        return res.status(201).json({
            message: 'Documento oficial guardado correctamente',
            documento
        });
    } catch (error) {
        await eliminarArchivo(req.file);

        console.error(
            'Error al guardar documento oficial:',
            error
        );

        if (error.statusCode) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        return res.status(500).json({
            message: 'Error interno al guardar documento oficial',
            error: error.message
        });
    }
};

//ACTUALIZAR DOCUMENTO
const updateDocumento = async (req, res) => {
    try {
        const {
            titulo,
            estado,
            publicado,
            orden
        } = req.body;

        const documento = await updateDocumentoService(
            req.params.id,
            {
                titulo,
                estado,
                publicado,
                orden,
                archivo: req.file
            }
        );

        return res.status(200).json({
            message:
                'Documento oficial actualizado correctamente',
            documento
        });
    } catch (error) {
        await eliminarArchivo(req.file);

        console.error(
            'Error al actualizar documento oficial:',
            error
        );

        if (error.statusCode) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        return res.status(500).json({
            message:
                'Error interno al actualizar documento oficial',
            error: error.message
        });
    }
};

//ELIMINAR DOCUMENTO
const deleteDocumento = async (req, res) => {
    try {
        const resultado = await deleteDocumentoService(
            req.params.id
        );

        return res.status(200).json(resultado);
    } catch (error) {
        console.error(
            'Error al eliminar documento oficial:',
            error
        );

        if (error.statusCode) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        return res.status(500).json({
            message:
                'Error interno al eliminar documento oficial',
            error: error.message
        });
    }
};
module.exports = {
    listarReglamentosPublicos,
    getDocumentos,
    getDocumentosAdmin,
    createDocumento,
    updateDocumento,
    deleteDocumento
};