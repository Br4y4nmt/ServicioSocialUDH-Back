const fs = require('fs');
const path = require('path');

const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const CartaAceptacion = require(
  '../../../../models/CartaAceptacion'
);

const ObservacionTrabajoSocial = require(
  '../../../../models/ObservacionTrabajoSocial'
);

const declinarTrabajoSocial = async ({
  trabajoId,
  observacion,
  nuevoEstado,
  usuarioId
}) => {
  if (
    !trabajoId ||
    !observacion ||
    !nuevoEstado
  ) {
    const error = new Error(
      'trabajo_id, nuevo_estado y observacion son obligatorios'
    );

    error.status = 400;
    throw error;
  }

  if (
    !['aceptado', 'rechazado'].includes(
      nuevoEstado
    )
  ) {
    const error = new Error(
      'nuevo_estado debe ser "aceptado" o "rechazado"'
    );

    error.status = 400;
    throw error;
  }

  const trabajo =
    await TrabajoSocialSeleccionado.findByPk(
      trabajoId
    );

  if (!trabajo) {
    const error = new Error(
      'Trabajo social no encontrado'
    );

    error.status = 404;
    throw error;
  }

  if (
    trabajo.conformidad_plan_social !== null
  ) {
    const error = new Error(
      `Ya no se puede declinar porque la conformidad del plan social está en estado "${trabajo.conformidad_plan_social}".`
    );

    error.status = 400;
    throw error;
  }

  const estadoActual =
    trabajo.estado_plan_labor_social;

  if (estadoActual === nuevoEstado) {
    const error = new Error(
      `El trabajo ya está en estado "${estadoActual}".`
    );

    error.status = 400;
    throw error;
  }

  if (
    nuevoEstado === 'rechazado' &&
    ['pendiente', 'aceptado'].includes(
      estadoActual
    )
  ) {
    if (trabajo.carta_aceptacion_pdf) {
      const posiblesRutas = [
        path.join(
          __dirname,
          '..',
          '..',
          '..',
          '..',
          'uploads',
          'planes_labor_social',
          trabajo.carta_aceptacion_pdf
        ),
        path.join(
          __dirname,
          '..',
          '..',
          '..',
          '..',
          'uploads',
          'cartas_aceptacion',
          trabajo.carta_aceptacion_pdf
        )
      ];

      for (const rutaPDF of posiblesRutas) {
        try {
          if (fs.existsSync(rutaPDF)) {
            await fs.promises.unlink(rutaPDF);

            console.log(
              'Carta de aceptación eliminada:',
              rutaPDF
            );

            break;
          }
        } catch (err) {
          console.error(
            'Error al eliminar carta_aceptacion_pdf en',
            rutaPDF,
            err
          );
        }
      }
    }

    await trabajo.update({
      estado_plan_labor_social:
        'rechazado',
      carta_aceptacion_pdf: null
    });

    try {
      if (
        trabajo.tipo_servicio_social ===
        'grupal'
      ) {
        const cartas =
          await CartaAceptacion.findAll({
            where: {
              trabajo_id: trabajo.id
            }
          });

        for (const carta of cartas) {
          const nombreArchivo =
            carta.nombre_archivo_pdf;

          const rutaCarta = path.join(
            __dirname,
            '..',
            '..',
            '..',
            '..',
            'uploads',
            'cartas_aceptacion',
            nombreArchivo
          );

          try {
            if (fs.existsSync(rutaCarta)) {
              await fs.promises.unlink(
                rutaCarta
              );

              console.log(
                'Carta de aceptación de integrante eliminada:',
                rutaCarta
              );
            }
          } catch (err) {
            console.error(
              'Error al eliminar archivo de carta de aceptación (integrante):',
              rutaCarta,
              err
            );
          }
        }

        if (cartas.length > 0) {
          await CartaAceptacion.destroy({
            where: {
              trabajo_id: trabajo.id
            }
          });

          console.log(
            `Registros de cartas_aceptacion para trabajo ${trabajo.id} eliminados de la BD.`
          );
        }
      }
    } catch (err) {
      console.error(
        'Error al procesar cartas_aceptacion para trabajo grupal:',
        err
      );
    }
  } else if (
    estadoActual === 'rechazado' &&
    nuevoEstado === 'aceptado'
  ) {
    await trabajo.update({
      estado_plan_labor_social:
        'aceptado'
    });
  } else {
    const error = new Error(
      `Transición de estado no permitida: ${estadoActual} → ${nuevoEstado}`
    );

    error.status = 400;
    throw error;
  }

  await ObservacionTrabajoSocial.create({
    trabajo_id: trabajo.id,
    usuario_id: usuarioId,
    tipo: 'cambio_estado',
    observacion
  });

  return {
    message:
      `Estado cambiado de "${estadoActual}" a "${nuevoEstado}" y observación registrada correctamente.`
  };
};

module.exports = {
  declinarTrabajoSocial
};