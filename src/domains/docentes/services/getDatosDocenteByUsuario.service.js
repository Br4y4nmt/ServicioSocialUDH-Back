const { Docentes } = require('../../../../models');
const { incluirProgramaDocente, datosDocente } = require('./programaDocente');

const getDatosDocenteByUsuario = async (usuario_id) => {
    const docente = await Docentes.scope('conDatosUsuario').findOne({
        where: {
            id_usuario: usuario_id
        },
        include: [incluirProgramaDocente()]
    });

    if (!docente) {
        const error = new Error('Docente no encontrado');
        error.statusCode = 404;
        throw error;
    }

    return datosDocente(docente);
};

module.exports = {
    getDatosDocenteByUsuario
};