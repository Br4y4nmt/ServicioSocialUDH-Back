const Estudiantes = require('../../../../models/Estudiantes');

const getTotalEstudiantes = async () => {
    const total = await Estudiantes.count();

    return {
        total
    };
};

module.exports = {
    getTotalEstudiantes
};