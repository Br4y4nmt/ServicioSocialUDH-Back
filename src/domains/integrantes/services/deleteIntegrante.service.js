const fs = require('fs');
const path = require('path');

const sequelize = require(
  '../../../../config/database'
);

const IntegranteGrupo = require(
  '../../../../models/IntegranteGrupo'
);

const CartaAceptacion = require(
  '../../../../models/CartaAceptacion'
);

const deleteIntegrante = async (
  trabajoId,
  integranteId
) => {
  const t = await sequelize.transaction();

  try {
    const trabajoIdNumero = Number(trabajoId);
    const integranteIdNumero =
      Number(integranteId);

    if (
      !Number.isInteger(trabajoIdNumero) ||
      !Number.isInteger(integranteIdNumero)
    ) {
      const error = new Error(
        'ID de trabajo social o integrante inválido'
      );

      error.status = 400;
      throw error;
    }

    const integrante =
      await IntegranteGrupo.findOne({
        where: {
          id_integrante: integranteIdNumero,
          trabajo_social_id: trabajoIdNumero,
        },
        transaction: t,
      });

    if (!integrante) {
      const error = new Error(
        'Integrante no encontrado en este trabajo social'
      );

      error.status = 404;
      throw error;
    }

    const codigoUniversitario = String(
      integrante.codigo || ''
    ).trim();

    let archivosCarta = [];

    if (codigoUniversitario) {
      const cartas =
        await CartaAceptacion.findAll({
          where: {
            trabajo_id: trabajoIdNumero,
            codigo_universitario:
              codigoUniversitario,
          },
          attributes: [
            'id',
            'nombre_archivo_pdf',
          ],
          transaction: t,
        });

      archivosCarta = cartas
        .map(
          (carta) =>
            carta.nombre_archivo_pdf
        )
        .filter(Boolean);

      await CartaAceptacion.destroy({
        where: {
          trabajo_id: trabajoIdNumero,
          codigo_universitario:
            codigoUniversitario,
        },
        transaction: t,
      });
    }

    await integrante.destroy({
      transaction: t,
    });

    await t.commit();

    for (const nombreArchivo of archivosCarta) {
      try {
        const rutaArchivo = path.join(
          __dirname,
          '..',
          '..',
          '..',
          '..',
          'uploads',
          'cartas_aceptacion',
          nombreArchivo
        );

        if (fs.existsSync(rutaArchivo)) {
          await fs.promises.unlink(rutaArchivo);
        }
      } catch (errorArchivo) {
        console.error(
          'Error al eliminar archivo físico de carta de aceptación:',
          errorArchivo
        );
      }
    }

    return {
      message:
        'Integrante eliminado correctamente',
      integrante_eliminado: {
        id_integrante: integranteIdNumero,
        trabajo_social_id: trabajoIdNumero,
        codigo:
          codigoUniversitario || null,
      },
      cartas_aceptacion_eliminadas:
        archivosCarta.length,
    };
  } catch (error) {
    await t.rollback();
    throw error;
  }
};

module.exports = {
  deleteIntegrante,
};