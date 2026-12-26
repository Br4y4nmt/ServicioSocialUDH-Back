const buscarDocumentoMiembro = require('../../documentos/buscarDocumentoMiembro');
const path = require('path');

const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const CartaTermino = require(
  '../../../../models/CartaTermino'
);

const crearError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const obtenerDocumentoCartaTermino = async ({
  trabajoId,
  codigo,
}) => {
  let rutaPDF;

  if (codigo) {
    const registro = await buscarDocumentoMiembro(CartaTermino, trabajoId, codigo);

    if (!registro?.nombre_archivo_pdf) {
      throw crearError(
        404,
        'Carta de término del integrante no encontrada'
      );
    }

    rutaPDF = path.join(
      __dirname,
      '../../../../uploads/cartas_termino_integrantes',
      path.basename(registro.nombre_archivo_pdf)
    );
  } else {
    const trabajo =
      await TrabajoSocialSeleccionado.findByPk(trabajoId);

    if (!trabajo?.carta_termino_pdf) {
      throw crearError(
        404,
        'Carta de término principal no encontrada'
      );
    }

    rutaPDF = path.join(
      __dirname,
      '../../../../uploads/cartas_termino',
      path.basename(trabajo.carta_termino_pdf)
    );
  }

  return rutaPDF;
};

module.exports = {
  obtenerDocumentoCartaTermino,
};
