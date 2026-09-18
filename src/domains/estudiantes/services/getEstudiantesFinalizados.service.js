const { Op } = require('sequelize');

const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const Estudiantes = require(
  '../../../../models/Estudiantes'
);

const ProgramasAcademicos = require(
  '../../../../models/ProgramasAcademicos'
);

const Facultades = require(
  '../../../../models/Facultades'
);

const IntegranteGrupo = require(
  '../../../../models/IntegranteGrupo'
);

const getEstudiantesFinalizados = async () => {
  const rows =
    await TrabajoSocialSeleccionado.findAll({
      where: {
        estado_informe_final: 'aprobado',
        certificado_final: {
          [Op.ne]: null,
        },
      },
      include: [
        {
          model: Estudiantes,
          required: true,
          attributes: [
            'id_estudiante',
            'id_usuario',
            'nombre_estudiante',
            'dni',
            'email',
            'codigo',
            'celular',
            'sede',
            'modalidad',
            'estado',
          ],
          include: [
            {
              model: ProgramasAcademicos,
              as: 'programa',
              attributes: [
                'id_programa',
                'nombre_programa',
              ],
            },
            {
              model: Facultades,
              as: 'facultad',
              attributes: [
                'id_facultad',
                'nombre_facultad',
              ],
            },
          ],
        },
      ],
      attributes: [
        'id',
        'usuario_id',
        'estado_informe_final',
        'certificado_final',
        'informe_final_pdf',
        'tipo_servicio_social',
        'createdAt',
      ],
      order: [['createdAt', 'DESC']],
    });

  const data = await Promise.all(
    rows.map(async (row) => {
      const item = row.get({
        plain: true,
      });

      const trabajo = {
        id: item.id,
        usuario_id: item.usuario_id,
        estado_informe_final:
          item.estado_informe_final,
        certificado_final:
          item.certificado_final,
        informe_final_pdf:
          item.informe_final_pdf,
        tipo_servicio_social:
          item.tipo_servicio_social,
        createdAt: item.createdAt,
      };

      const esGrupal =
        (item.tipo_servicio_social || '')
          .toString()
          .trim()
          .toLowerCase() === 'grupal';

      if (esGrupal) {
        const integrantesDB =
          await IntegranteGrupo.findAll({
            where: {
              trabajo_social_id: item.id,
            },
            attributes: [
              'id_integrante',
              'trabajo_social_id',
              'correo_institucional',
              'codigo',
              'nombre_completo',
              'dni',
              'facultad',
              'programa_academico',
              'estado',
              'createdAt',
              'updatedAt',
            ],
            order: [
              ['id_integrante', 'ASC'],
            ],
          });

        trabajo.integrantes_grupo =
          integrantesDB.map((integrante) => {
            const plain = integrante.get({
              plain: true,
            });

            const correo = (
              plain.correo_institucional || ''
            ).trim();

            const codigo =
              plain.codigo ||
              (
                correo.includes('@')
                  ? correo.split('@')[0]
                  : null
              );

            return {
              id_estudiante: null,
              id_usuario: null,
              nombre_estudiante:
                plain.nombre_completo || null,
              dni: plain.dni || null,
              email: correo || null,
              codigo: codigo || null,
              celular: null,
              sede: null,
              modalidad: null,
              estado:
                plain.estado ||
                'NO_ATENDIDO',
              programa:
                plain.programa_academico
                  ? {
                      id_programa: null,
                      nombre_programa:
                        plain.programa_academico,
                    }
                  : null,
              facultad:
                plain.facultad
                  ? {
                      id_facultad: null,
                      nombre_facultad:
                        plain.facultad,
                    }
                  : null,
              __integrante_grupo: {
                id_integrante:
                  plain.id_integrante,
                trabajo_social_id:
                  plain.trabajo_social_id,
                correo_institucional:
                  correo,
                estado:
                  plain.estado ||
                  'NO_ATENDIDO',
              },
            };
          });
      }

      return {
        estudiante: item.Estudiante,
        trabajo,
      };
    })
  );

  return {
    total: data.length,
    data,
    meta: {
      udhDown: false,
    },
  };
};

module.exports = {
  getEstudiantesFinalizados,
};