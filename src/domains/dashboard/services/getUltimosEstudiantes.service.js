const Estudiantes = require('../../../../models/Estudiantes');
const ProgramasAcademicos = require('../../../../models/ProgramasAcademicos');
const Facultades = require('../../../../models/Facultades');

const getUltimosEstudiantes = async () => {
    const estudiantes = await Estudiantes.findAll({
        include: [
            {
                model: ProgramasAcademicos,
                as: 'programa',
                attributes: ['nombre_programa']
            },
            {
                model: Facultades,
                as: 'facultad',
                attributes: ['nombre_facultad']
            }
        ],
        order: [
            ['id_estudiante', 'DESC']
        ],
        limit: 10
    });

    return estudiantes.map((e) => ({
        id: e.id_estudiante,
        codigo: e.codigo,
        estudiante: e.nombre_estudiante,
        facultad: e.facultad?.nombre_facultad || 'SIN FACULTAD',
        programa: e.programa?.nombre_programa || 'SIN PROGRAMA',
        estado: 'ACTIVO'
    }));
};

module.exports = {
    getUltimosEstudiantes
};