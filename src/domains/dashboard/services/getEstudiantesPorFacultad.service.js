const { fn, col } = require('sequelize');
const Estudiantes = require('../../../../models/Estudiantes');
const Facultades = require('../../../../models/Facultades');

const getEstudiantesPorFacultad = async () => {
    const rows = await Estudiantes.findAll({
        attributes: [
            [col('facultad.nombre_facultad'), 'facultad'],
            [fn('COUNT', col('Estudiantes.id_estudiante')), 'total']
        ],
        include: [
            {
                model: Facultades,
                as: 'facultad',
                attributes: []
            }
        ],
        group: [
            'facultad.id_facultad',
            'facultad.nombre_facultad'
        ],
        raw: true
    });

    return rows.map((r) => ({
        facultad: r.facultad,
        total: Number(r.total)
    }));
};

module.exports = {
    getEstudiantesPorFacultad
};