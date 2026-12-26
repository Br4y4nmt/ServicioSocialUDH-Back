const { conCuentaDocente } = require('./conCuentaDocente');
const TrabajoSocialSeleccionado = require('../../../../models/TrabajoSocialSeleccionado');

const deleteDocente = async (id_docente) => {
    await conCuentaDocente({ id_docente }, async (docente, usuario, transaction) => {
        const proyectoPendiente = await TrabajoSocialSeleccionado.findOne({
            transaction,
            lock: transaction.LOCK.UPDATE,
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

        await docente.destroy({ transaction });
        await usuario.destroy({ transaction });
    });

    return {
        message: 'Docente y usuario eliminados exitosamente.'
    };
};

module.exports = {
    deleteDocente
};