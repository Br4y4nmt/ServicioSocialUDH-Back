const Estudiantes = require(
  '../../../../models/Estudiantes'
);

const ProgramasAcademicos = require(
  '../../../../models/ProgramasAcademicos'
);

const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const crearError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const getSeguimiento = async ({
  idEstudiante,
}) => {
  const estudiante = await Estudiantes.findByPk(
    idEstudiante,
    {
      attributes: [
        'id_estudiante',
        'id_usuario',
        'nombre_estudiante',
      ],
      include: [
        { association: 'Usuario', attributes: ['email'], required: true },
        {
          model: ProgramasAcademicos,
          as: 'programa',
          attributes: ['nombre_programa'],
        },
      ],
    }
  );

  if (!estudiante) {
    throw crearError(
      404,
      'Estudiante no encontrado'
    );
  }

  const tramite =
    await TrabajoSocialSeleccionado.findOne({
      where: {
        usuario_id: estudiante.id_usuario,
      },
      order: [['id', 'DESC']],
      attributes: [
        'estado_plan_labor_social',
        'conformidad_plan_social',
        'solicitud_termino',
        'estado_informe_final',
      ],
    });

  return {
    estudiante: estudiante.nombre_estudiante,
    email: estudiante.Usuario.email,
    programa:
      estudiante.programa?.nombre_programa ||
      'SIN PROGRAMA',
    pasos: [
      {
        paso: 'Plan de Labor Social',
        estado:
          tramite?.estado_plan_labor_social ||
          'pendiente',
        tooltip:
          'El estudiante registró su plan de labor social para revisión.',
      },
      {
        paso: 'Conformidad del Plan',
        estado:
          tramite?.conformidad_plan_social ||
          'pendiente',
        tooltip:
          'El docente supervisor debe aprobar o rechazar el plan presentado (documento pdf creado mediante el sistema).',
      },
      {
        paso: 'Solicitud de Carta de Término',
        estado:
          tramite?.solicitud_termino ||
          'no_solicitada',
        tooltip:
          'El estudiante aun no solicita la carta de término al docente superisor o el docente aun no le aprobo su solicitud.',
      },
      {
        paso: 'Informe Final',
        estado:
          tramite?.estado_informe_final ||
          'pendiente',
        tooltip:
          'El informe final debe ser enviado y aprobado por el docente para finalizar el trámite y brindarle su certificado.',
      },
    ],
  };
};

module.exports = {
  getSeguimiento,
};