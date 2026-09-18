const { fn, col } = require('sequelize');
const Estudiantes = require('../../../../models/Estudiantes');

const getResumenEstudiantes = async () => {
    const totalEstudiantes = await Estudiantes.count();

    const porSedeRaw = await Estudiantes.findAll({
        attributes: [
            'sede',
            [fn('COUNT', col('id_estudiante')), 'total']
        ],
        group: ['sede'],
        raw: true
    });

    const porSede = porSedeRaw
        .filter((r) => r.sede !== null)
        .map((r) => ({
            sede: r.sede,
            total: Number(r.total)
        }));

    const porModalidadRaw = await Estudiantes.findAll({
        attributes: [
            'modalidad',
            [fn('COUNT', col('id_estudiante')), 'total']
        ],
        group: ['modalidad'],
        raw: true
    });

    const porModalidad = porModalidadRaw
        .filter((r) => r.modalidad !== null)
        .map((r) => ({
            modalidad: r.modalidad,
            total: Number(r.total)
        }));

    return {
        totalEstudiantes,
        porSede,
        porModalidad
    };
};

module.exports = {
    getResumenEstudiantes
};