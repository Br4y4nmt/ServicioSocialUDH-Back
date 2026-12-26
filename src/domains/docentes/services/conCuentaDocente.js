const { UniqueConstraintError, ForeignKeyConstraintError } = require('sequelize');
const Docentes = require('../../../../models/Docentes');
const { guardarFirma, retirarSiLibre } = require('./firmas');
const Usuario = require('../../../../models/Usuario');

function errorCuenta(statusCode, mensaje) {
    return Object.assign(new Error(mensaje), { statusCode });
}

async function conCuentaDocente(where, operar, archivoFirma) {
    const nueva = archivoFirma ? await guardarFirma(archivoFirma) : null;
    let anterior;
    let confirmando = false;
    try {
        const resultado = await Docentes.sequelize.transaction(async transaction => {
            // Mantener el mismo orden de bloqueo en edición y eliminación.
            const opciones = { transaction, lock: transaction.LOCK.UPDATE };
            const docente = await Docentes.findOne({ where, ...opciones });
            if (!docente) throw errorCuenta(404, 'Docente no encontrado');

            const usuario = await Usuario.findByPk(docente.id_usuario, opciones);
            if (!usuario) throw errorCuenta(409, 'El docente no tiene una cuenta vinculada válida.');

            const previa = docente.firma_digital;
            if (nueva) docente.firma_digital = nueva;
            const respuesta = await operar(docente, usuario, transaction);
            if (previa !== docente.firma_digital) anterior = previa;
            confirmando = true;
            return respuesta;
        });
        await retirarSiLibre(anterior);
        return resultado;
    } catch (error) {
        // Si se perdió la confirmación del COMMIT, conservar ambos archivos.
        if (nueva && !confirmando) await retirarSiLibre(nueva);
        if (nueva && confirmando) console.error('Firma con confirmación pendiente', nueva);
        if (error instanceof UniqueConstraintError) {
            throw errorCuenta(409, 'El correo o DNI ya está registrado.');
        }
        if (error instanceof ForeignKeyConstraintError) {
            throw errorCuenta(409, 'No se pudo completar la operación por los registros vinculados al docente o su cuenta.');
        }
        throw error;
    }
}

module.exports = { conCuentaDocente };
