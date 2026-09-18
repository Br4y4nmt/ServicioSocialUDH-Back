const DocumentoOficial = require('../../../../models/DocumentoOficial');

const getDocumentosAdmin = async () => {
    return await DocumentoOficial.findAll({
        order: [
            ['orden', 'ASC'],
            ['fecha_carga', 'DESC']
        ]
    });
};

module.exports = {
    getDocumentosAdmin
};