const Estudiantes = require(
    '../../../../models/Estudiantes'
);

const ProgramasAcademicos = require(
    '../../../../models/ProgramasAcademicos'
);

const Facultades = require(
    '../../../../models/Facultades'
);

const getEstudianteByUsuario = async (
    usuarioId
) => {
    const estudiante =
        await Estudiantes.findOne({
            where: {
                id_usuario: usuarioId
            },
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

    if (!estudiante) {
        const error = new Error(
            'Estudiante no encontrado'
        );
        error.statusCode = 404;
        throw error;
    }

    return estudiante;
};

module.exports = {
    getEstudianteByUsuario
};