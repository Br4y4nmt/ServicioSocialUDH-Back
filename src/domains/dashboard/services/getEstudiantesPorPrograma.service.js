const { fn, col } = require('sequelize');
const Estudiantes = require('../../../../models/Estudiantes');
const ProgramasAcademicos = require('../../../../models/ProgramasAcademicos');

const getEstudiantesPorPrograma = async () => {
    const rows = await Estudiantes.findAll({
        attributes: [
            [col('programa.nombre_programa'), 'programa'],
            [fn('COUNT', col('Estudiantes.id_estudiante')), 'total']
        ],
        include: [
            {
                model: ProgramasAcademicos,
                as: 'programa',
                attributes: []
            }
        ],
        group: [
            'programa.id_programa',
            'programa.nombre_programa'
        ],
        raw: true
    });

    return rows.map((r) => ({
        programa: r.programa,
        total: Number(r.total)
    }));
};

module.exports = {
    getEstudiantesPorPrograma
};