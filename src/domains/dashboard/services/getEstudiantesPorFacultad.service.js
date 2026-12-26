const { fn, col } = require('sequelize');
const Estudiantes = require('../../../../models/Estudiantes');

const getEstudiantesPorFacultad = async () => {
    const rows = await Estudiantes.findAll({
        attributes: [
            [col('programa.Facultade.nombre_facultad'), 'facultad'],
            [fn('COUNT', col('Estudiantes.id_estudiante')), 'total']
        ],
        include: [{
            association: 'programa', attributes: [],
            include: [{ association: 'Facultade', attributes: [] }]
        }],
        group: [col('programa.Facultade.id_facultad'), col('programa.Facultade.nombre_facultad')],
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