const Docentes = require('../../../../models/Docentes');
const Usuario = require('../../../../models/Usuario');
const TrabajoSocialSeleccionado = require('../../../../models/TrabajoSocialSeleccionado');

const deleteDocente = async (id_docente) => {
    const docente = await Docentes.findByPk(id_docente);

    if (!docente) {
        const error = new Error('Docente no encontrado');
        error.statusCode = 404;
        throw error;
    }

    const proyectoPendiente = await TrabajoSocialSeleccionado.findOne({
        where: {
            docente_id: id_docente,
            certificado_final: null
        }
    });

    if (proyectoPendiente) {
        const error = new Error(
            'No se puede eliminar este docente porque tiene proyectos asignados sin certificado final.'
        );
        error.statusCode = 409;
        throw error;
    }

    const usuarioId = docente.id_usuario;

    await docente.destroy();

    if (usuarioId) {
        const usuario = await Usuario.findByPk(usuarioId);

        if (usuario) {
            await usuario.destroy();
        }
    }

    return {
        message: 'Docente y usuario eliminados exitosamente.'
    };
};

module.exports = {
    deleteDocente
};