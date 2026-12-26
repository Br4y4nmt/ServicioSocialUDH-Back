const Estudiantes = require('../../../../models/Estudiantes');
const { programaConFacultad } = require('../../estudiantes/services/programaConFacultad');

const getUltimosEstudiantes = async () => {
    const estudiantes = await Estudiantes.findAll({
        attributes: ['id_estudiante', 'codigo', 'nombre_estudiante'],
        include: [programaConFacultad()],
        order: [
            ['id_estudiante', 'DESC']
        ],
        limit: 10
    });

    return estudiantes.map((e) => ({
        id: e.id_estudiante,
        codigo: e.codigo,
        estudiante: e.nombre_estudiante,
        facultad: e.programa?.Facultade?.nombre_facultad || 'SIN FACULTAD',
        programa: e.programa?.nombre_programa || 'SIN PROGRAMA',
        estado: 'ACTIVO'
    }));
};

module.exports = {
    getUltimosEstudiantes
};