const DocumentoOficial = require('../../../../models/DocumentoOficial');

const getDocumentos = async () => {
    return await DocumentoOficial.findAll({
        where: {
            publicado: true,
            estado: 'VIGENTE'
        },
        attributes: [
            'id_documento',
            'titulo',
            'nombre_original',
            'ruta_archivo',
            'tipo',
            'tamano_bytes',
            'estado',
            'fecha_carga'
        ],
        order: [
            ['orden', 'ASC'],
            ['fecha_carga', 'DESC']
        ]
    });
};

module.exports = {
    getDocumentos
};