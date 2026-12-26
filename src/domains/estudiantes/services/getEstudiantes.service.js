const { programaConFacultad, perfilAcademico } = require('./programaConFacultad');
const { Estudiantes } = require('../../../../models');

const getEstudiantes = async () => {
    const estudiantes = await Estudiantes.scope('conDatosUsuario').findAll({
        include: [programaConFacultad()]
    });
    return estudiantes.map(fila => perfilAcademico(fila.get({ plain: true })));
};

module.exports = {
    getEstudiantes
};