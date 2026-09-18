const Estudiantes = require(
    '../../../../models/Estudiantes'
);

const ProgramasAcademicos = require(
    '../../../../models/ProgramasAcademicos'
);

const Facultades = require(
    '../../../../models/Facultades'
);

const getEstudiantes = async () => {
    return await Estudiantes.findAll({
        include: [
            {
                model: ProgramasAcademicos,
                as: 'programa',
                attributes: [
                    'nombre_programa'
                ]
            },
            {
                model: Facultades,
                as: 'facultad',
                attributes: [
                    'nombre_facultad'
                ]
            }
        ]
    });
};

module.exports = {
    getEstudiantes
};