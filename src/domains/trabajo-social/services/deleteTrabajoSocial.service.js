const fs = require('fs');
const path = require('path');

const sequelize = require(
  '../../../../config/database'
);

const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const CartaAceptacion = require(
  '../../../../models/CartaAceptacion'
);

const CronogramaActividades = require(
  '../../../../models/CronogramaActividad'
);

const IntegranteGrupo = require(
  '../../../../models/IntegranteGrupo'
);

const deleteTrabajoSocial = async (
  trabajoId
) => {
  const transaction =
    await sequelize.transaction();

  try {
    const idTrabajo = Number(trabajoId);

    if (
      !Number.isInteger(idTrabajo) ||
      idTrabajo <= 0
    ) {
      const error = new Error(
        'ID de trabajo social inválido'
      );

      error.status = 400;
      throw error;
    }

    const trabajo =
      await TrabajoSocialSeleccionado.findByPk(
        idTrabajo,
        {
          transaction,
        }
      );

    if (!trabajo) {
      const error = new Error(
        'Trabajo social no encontrado'
      );

      error.status = 404;
      throw error;
    }

    const trabajoPlain = trabajo.get({
      plain: true,
    });

    const cartasAceptacion =
      await CartaAceptacion.findAll({
        where: {
          trabajo_id: idTrabajo,
        },
        attributes: [
          'id',
          'codigo_universitario',
          'nombre_archivo_pdf',
        ],
        transaction,
      });

    const archivosCartas =
      cartasAceptacion
        .map((carta) => {
          const cartaPlain = carta.get({
            plain: true,
          });

          return cartaPlain.nombre_archivo_pdf;
        })
        .filter(Boolean);

    if (trabajoPlain.carta_aceptacion_pdf) {
      archivosCartas.push(
        trabajoPlain.carta_aceptacion_pdf
      );
    }

    const archivosCartasUnicos = [
      ...new Set(archivosCartas),
    ];

    const actividadesEliminadas =
      await CronogramaActividades.destroy({
        where: {
          trabajo_social_id: idTrabajo,
        },
        transaction,
      });

    const cartasEliminadas =
      await CartaAceptacion.destroy({
        where: {
          trabajo_id: idTrabajo,
        },
        transaction,
      });

    const integrantesEliminados =
      await IntegranteGrupo.destroy({
        where: {
          trabajo_social_id: idTrabajo,
        },
        transaction,
      });

    await trabajo.destroy({
      transaction,
    });

    await transaction.commit();

    let archivosFisicosEliminados = 0;
    const archivosNoEliminados = [];

    for (
      const nombreArchivo
      of archivosCartasUnicos
    ) {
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
          await fs.promises.unlink(
            rutaArchivo
          );

          archivosFisicosEliminados++;
        }
      } catch (errorArchivo) {
        console.error(
          `Error al eliminar la carta ${nombreArchivo}:`,
          errorArchivo
        );

        archivosNoEliminados.push(
          nombreArchivo
        );
      }
    }

    return {
      message:
        'Trabajo social eliminado correctamente',

      trabajo_eliminado: {
        id: idTrabajo,
        tipo_servicio_social:
          trabajoPlain.tipo_servicio_social,
      },

      registros_eliminados: {
        integrantes:
          integrantesEliminados,
        cartas_aceptacion:
          cartasEliminadas,
        actividades:
          actividadesEliminadas,
      },

      archivos: {
        cartas_eliminadas:
          archivosFisicosEliminados,
        no_eliminados:
          archivosNoEliminados,
      },
    };
  } catch (error) {
    if (!transaction.finished) {
      await transaction.rollback();
    }

    throw error;
  }
};

module.exports = {
  deleteTrabajoSocial,
};