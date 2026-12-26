const buscarDocumentoMiembro = require('../../documentos/buscarDocumentoMiembro');
const path = require('path');
const CartaAceptacion = require('../../../../models/CartaAceptacion');

const TrabajoSocialSeleccionado = require(
    '../../../../models/TrabajoSocialSeleccionado'
);


const crearError = (status, message) => {
    const error = new Error(message);
    error.status = status;
    return error;
};

const obtenerDocumentoCartaAceptacion = async (
    id
) => {
    const datos = /^(\d+)(?:_(\d+))?$/.exec(String(id));
    if (!datos) throw crearError(404, 'Documento no encontrado.');
    const trabajo = await TrabajoSocialSeleccionado.findByPk(datos[1]);
    if (!trabajo || trabajo.estado_plan_labor_social === 'rechazado') {
        throw crearError(404, 'Esta carta de aceptación no está vigente.');
    }
    const carta = datos[2] && await buscarDocumentoMiembro(CartaAceptacion, trabajo.id, datos[2]);
    const nombreArchivo = datos[2] ? carta?.nombre_archivo_pdf : trabajo.carta_aceptacion_pdf;
    if (!nombreArchivo || path.basename(nombreArchivo) !== nombreArchivo) throw crearError(404, 'Archivo no encontrado para este trabajo social');
    const rutaPDF = path.join(__dirname, '../../../../uploads/cartas_aceptacion', nombreArchivo);

    return rutaPDF;
};

module.exports = {
    obtenerDocumentoCartaAceptacion
};