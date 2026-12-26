const { agruparIntegrantes } = require('../../integrantes/services/datosIntegrantes');
const { Op } = require('sequelize');

const TrabajoSocialSeleccionado = require(
  '../../../../models/TrabajoSocialSeleccionado'
);

const Estudiantes = require(
  '../../../../models/Estudiantes'
);

const { programaConFacultad, perfilAcademico } = require('./programaConFacultad');

const getEstudiantesFinalizados = async ({ incluirCelular = false } = {}) => {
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
            'codigo',
            'sede',
            'modalidad',
            'estado',
          ],
          include: [
            { association: 'Usuario', attributes: ['dni', 'email', 'whatsapp'], required: true },
            programaConFacultad(),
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

  const ids = rows.filter(row => row.tipo_servicio_social === 'grupal').map(row => row.id);
  const grupos = await agruparIntegrantes(ids, { incluirCelular });
  const data = rows.map((row) => {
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
        const integrantes = grupos[item.id] || [];
        trabajo.integrantes_grupo =
          integrantes.map((plain) => {

            const correo = (
              plain.correo_institucional || ''
            ).trim();

            const codigo = plain.codigo;

            return {
              id_estudiante: null,
              id_usuario: null,
              nombre_estudiante:
                plain.nombre_completo || null,
              dni: plain.dni || null,
              email: correo || null,
              codigo: codigo || null,
              celular: plain.celular || null,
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

      const { Usuario: cuenta, ...perfil } = item.Estudiante;
      return {
        estudiante: { ...perfilAcademico(perfil), dni: cuenta.dni, email: cuenta.email, celular: cuenta.whatsapp },
        trabajo,
      };
    });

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