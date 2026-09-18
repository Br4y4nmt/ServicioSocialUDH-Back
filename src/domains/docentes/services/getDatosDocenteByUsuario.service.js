const Docentes = require('../../../../models/Docentes');
const Facultades = require('../../../../models/Facultades');
const ProgramasAcademicos = require('../../../../models/ProgramasAcademicos');

const getDatosDocenteByUsuario = async (usuario_id) => {
    const docente = await Docentes.findOne({
        where: {
            id_usuario: usuario_id
        },
        include: [
            {
                model: Facultades,
                as: 'Facultade',
                attributes: ['id_facultad', 'nombre_facultad']
            },
            {
                model: ProgramasAcademicos,
                as: 'ProgramaDelDocente',
                attributes: ['id_programa', 'nombre_programa']
            }
        ]
    });

    if (!docente) {
        const error = new Error('Docente no encontrado');
        error.statusCode = 404;
        throw error;
    }

    return docente;
};

module.exports = {
    getDatosDocenteByUsuario
};