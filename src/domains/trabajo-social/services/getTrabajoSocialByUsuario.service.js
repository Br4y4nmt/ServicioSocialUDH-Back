const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const LineaDeAccion = require(
  '../../../../models/LineaDeAccion'
);

const { estaArchivada } = require('./vigencia');

const getTrabajoSocialByUsuario = async (
  usuarioId, trabajoId
) => {
  const trabajoSocial =
    await TrabajoSocialSeleccionado.findOne({
      where: {
        usuario_id: usuarioId,
        ...(trabajoId ? { id: trabajoId, tipo_servicio_social: 'grupal' } : {}),
      },
      order: [['id', 'DESC']],
      attributes: [
        'id',
        'usuario_id',
        'programa_academico_id',
        'docente_id',
        'labor_social_id',
        'estado_plan_labor_social',
        'facultad_id',
        'linea_accion_id',
        'conformidad_plan_social',
        'archivo_plan_social',
        'tipo_servicio_social',
        'solicitud_termino',
        'carta_aceptacion_pdf',
        'informe_final_pdf',
        'carta_termino_pdf',
        'estado_informe_final',
        'certificado_final',
      ],
      include: [
        {
          model: LineaDeAccion,
          as: 'lineaAccion',
          attributes: ['nombre_linea'],
        },
      ],
    });

  if (!trabajoSocial) {
    return null;
  }

  if (trabajoSocial.estado_plan_labor_social === 'rechazado' && await estaArchivada(trabajoSocial.id)) {
    return null;
  }

  const plain =
    trabajoSocial.get({
      plain: true,
    });

  plain.linea_accion =
    plain.lineaAccion
      ? plain.lineaAccion.nombre_linea
      : '';

  delete plain.lineaAccion;

  return plain;
};

module.exports = {
  getTrabajoSocialByUsuario,
};