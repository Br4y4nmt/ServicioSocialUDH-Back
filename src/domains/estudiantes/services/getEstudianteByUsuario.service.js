const { programaConFacultad, perfilAcademico } = require('./programaConFacultad');
const { Estudiantes } = require('../../../../models');

const getEstudianteByUsuario = async (
    usuarioId
) => {
    const estudiante = await Estudiantes.scope('conDatosUsuario').findOne({
        where: { id_usuario: usuarioId },
        include: [programaConFacultad()]
    });

    if (!estudiante) {
        const error = new Error(
            'Estudiante no encontrado'
        );
        error.statusCode = 404;
        throw error;
    }

    return perfilAcademico(estudiante.get({ plain: true }));
};

module.exports = {
    getEstudianteByUsuario
};