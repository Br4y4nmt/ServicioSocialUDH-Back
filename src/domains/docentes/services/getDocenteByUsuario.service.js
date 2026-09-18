const Docentes = require('../../../../models/Docentes');

const getDocenteByUsuario = async (usuario_id) => {
    const docente = await Docentes.findOne({
        where: {
            id_usuario: usuario_id
        },
        attributes: [
            'id_docente',
            'firma_digital'
        ]
    });

    if (!docente) {
        const error = new Error('Docente no encontrado');
        error.statusCode = 404;
        throw error;
    }

    return {
        id_docente: docente.id_docente,
        firma: docente.firma_digital
    };
};

module.exports = {
    getDocenteByUsuario
};