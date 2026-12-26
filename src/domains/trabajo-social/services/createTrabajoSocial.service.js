const { incluirEstudiante, datosIntegrante } = require('../../integrantes/services/datosIntegrantes');
const { prepararIntegrante } = require('../../integrantes/services/cuentaIntegrante.service');
const sequelize = require(
  '../../../../config/database'
);

const {
  TrabajoSocialSeleccionado,
  IntegranteGrupo
} = require('../../../../models');

const Estudiantes = require(
  '../../../../models/Estudiantes'
);

const { inscripcion } = require('../../reportes/periodos');
const SystemConfig = require(
  '../../../../models/SystemConfig'
);

const {
  getDatosAcademicosUDH
} = require(
  '../../../../services/udhservicenuevo'
);

const {
  Op
} = require('sequelize');

const { estadoVigente, grupoVigente } = require('./vigencia');
const { validarCupo } = require('../../labores/services/limites.service');

const createError = (
  status,
  message,
  extra = {}
) => {
  const error = new Error(message);

  error.status = status;
  error.extra = extra;

  return error;
};

const procesarSolicitud = async ({
  usuarioId,
  programaAcademicoId,
  docenteId,
  laborSocialId,
  facultadId,
  tipoServicioSocial,
  lineaAccionId,
  integrantes
}, soloConsulta) => {
  if (soloConsulta && tipoServicioSocial !== 'grupal') {
    throw createError(400, 'La revisión requiere una solicitud grupal.');
  }
  if (tipoServicioSocial === 'grupal' && Array.isArray(integrantes)) {
    await validarCupo(laborSocialId, integrantes.length + 1, null, lineaAccionId);
  }
  const t = await sequelize.transaction({ isolationLevel: 'READ COMMITTED' });

  try {
    if (
      !usuarioId ||
      isNaN(usuarioId)
    ) {
      throw createError(
        400,
        'usuario_id inválido'
      );
    }

    const principal = await Estudiantes.findOne({
      where: { id_usuario: Number(usuarioId) },
      attributes: ['id_estudiante', 'codigo', 'nombre_estudiante'],
      include: [{ association: 'Usuario', attributes: ['email'], required: true }],
      transaction: t, lock: soloConsulta ? false : t.LOCK.UPDATE
    });
    if (!principal?.codigo || (soloConsulta && !principal.nombre_estudiante?.trim())) {
      throw createError(400, 'No se pudo identificar al responsable. Revisa tu perfil.');
    }
    if (await IntegranteGrupo.findOne({
      where: { estudiante_id: principal.id_estudiante },
      include: [grupoVigente()], transaction: t
    })) {
      throw createError(409, 'Ya perteneces a un grupo de servicio social vigente.');
    }

    const servicioExistente =
      await TrabajoSocialSeleccionado.findOne({
        where: {
          ...estadoVigente(),
          usuario_id: parseInt(usuarioId)
        },
        transaction: t
      });

    if (servicioExistente) {
      throw createError(
        409,
        'Ya tienes un servicio social iniciado',
        {
          trabajo_social_id:
            servicioExistente.id
        }
      );
    }

    const config =
      await SystemConfig.findByPk(
        1,
        {
          transaction: t
        }
      );

    if (!config) {
      throw createError(
        500,
        'Configuración del sistema no encontrada'
      );
    }

    if (
      Number(
        config.inicio_servicio_social_habilitado
      ) !== 1
    ) {
      throw createError(
        403,
        'El inicio de servicio social está deshabilitado actualmente'
      );
    }

    if (
      !facultadId ||
      isNaN(facultadId)
    ) {
      throw createError(
        400,
        'facultad_id inválido'
      );
    }

    if (
      !programaAcademicoId ||
      isNaN(programaAcademicoId)
    ) {
      throw createError(
        400,
        'programa_academico_id inválido'
      );
    }

    if (
      !docenteId ||
      isNaN(docenteId)
    ) {
      throw createError(
        400,
        'docente_id inválido'
      );
    }

    if (
      !laborSocialId ||
      isNaN(laborSocialId)
    ) {
      throw createError(
        400,
        'labor_social_id inválido'
      );
    }

    if (
      !lineaAccionId ||
      isNaN(lineaAccionId)
    ) {
      throw createError(
        400,
        'linea_accion_id inválido'
      );
    }

    if (
      ![
        'individual',
        'grupal'
      ].includes(
        tipoServicioSocial
      )
    ) {
      throw createError(
        400,
        'tipo_servicio_social inválido'
      );
    }

    let integrantesProcesados = [];

    if (
      tipoServicioSocial ===
      'grupal'
    ) {
      if (
        !Array.isArray(
          integrantes
        )
      ) {
        throw createError(
          400,
          'Debes enviar un arreglo de integrantes'
        );
      }

      const codigos = integrantes
        .map((item) => {
          if (
            typeof item ===
              'string' ||
            typeof item ===
              'number'
          ) {
            return String(
              item
            ).trim();
          }

          if (
            item &&
            item.codigo
          ) {
            return String(
              item.codigo
            ).trim();
          }

          return '';
        });

      if (codigos.some(codigo => !/^\d{10}$/.test(codigo))) {
        throw createError(
          400,
          'Todos los integrantes deben tener un código universitario de 10 dígitos.'
        );
      }

      const codigoPropioEnIntegrantes =
        await Estudiantes.findOne({
          where: {
            id_usuario:
              parseInt(
                usuarioId
              ),
            codigo: {
              [Op.in]:
                codigos
            }
          },
          attributes: [
            'codigo'
          ],
          transaction: t
        });

      if (
        codigoPropioEnIntegrantes
      ) {
        throw createError(
          409,
          'No puedes agregarte a ti mismo como integrante del grupo',
          {
            codigo_conflictivo:
              codigoPropioEnIntegrantes.codigo
          }
        );
      }

      const seen = new Set();
      const duplicados =
        new Set();

      for (
        const codigo of codigos
      ) {
        if (
          seen.has(codigo)
        ) {
          duplicados.add(
            codigo
          );
        } else {
          seen.add(codigo);
        }
      }

      if (
        duplicados.size > 0
      ) {
        throw createError(
          409,
          'Hay códigos repetidos en el envío',
          {
            duplicados: [
              ...duplicados
            ]
          }
        );
      }

      const resultados =
        await Promise.all(
          codigos.map(
            async (codigo) => {
              const datos =
                await getDatosAcademicosUDH(
                  codigo
                );

              return {
                codigoSolicitado:
                  codigo,
                datos
              };
            }
          )
        );

      const noEncontrados =
        resultados
          .filter(
            (r) =>
              !r.datos
          )
          .map(
            (r) =>
              r.codigoSolicitado
          );

      if (
        noEncontrados.length >
        0
      ) {
        throw createError(
          404,
          'No se encontraron datos académicos para algunos códigos',
          {
            codigos_no_encontrados:
              noEncontrados
          }
        );
      }

      if (resultados.some(r => r.datos.codigo && String(r.datos.codigo).trim() !== r.codigoSolicitado)) {
        throw createError(409, 'La universidad devolvió un código diferente al consultado. Verifica los códigos.');
      }

      const erroresValidacion =
        resultados
          .map((r) => {
            const codigo =
              String(
                r.datos
                  .codigo ||
                  r.codigoSolicitado
              );

            const esVirtual =
              codigo.startsWith(
                '1'
              );

            const anio =
              esVirtual
                ? parseInt(
                    codigo.substring(
                      1,
                      5
                    )
                  )
                : parseInt(
                    codigo.substring(
                      0,
                      4
                    )
                  );

            const ciclo =
              parseInt(
                r.datos.ciclo
              );

            const errores = [];

            if (
              isNaN(anio) ||
              anio < 2021
            ) {
              errores.push(
                'codigo_menor_2021'
              );
            }

            if (
              isNaN(ciclo) ||
              ciclo < 8
            ) {
              errores.push(
                'ciclo_menor_8'
              );
            }

            if (
              errores.length >
              0
            ) {
              return {
                codigo,
                errores,
                ciclo:
                  r.datos.ciclo
              };
            }

            return null;
          })
          .filter(Boolean);

      if (
        erroresValidacion.length >
        0
      ) {
        throw createError(
          400,
          'Algunos integrantes no cumplen con los requisitos (código menor a 2021 y ciclo menor a 8)',
          {
            detalles:
              erroresValidacion
          }
        );
      }

      const sinCorreo =
        resultados
          .filter(
            (r) =>
              !r.datos.email
          )
          .map(
            (r) =>
              r.codigoSolicitado
          );

      if (
        sinCorreo.length > 0
      ) {
        throw createError(
          400,
          'Algunos estudiantes no tienen correo institucional en la consulta externa',
          {
            codigos_sin_correo:
              sinCorreo
          }
        );
      }

      const correosInvalidos =
        resultados
          .filter(
            (r) =>
              !String(
                r.datos.email
              )
                .toLowerCase()
                .endsWith(
                  '@udh.edu.pe'
                )
          )
          .map((r) => ({
            codigo:
              r.codigoSolicitado,
            correo:
              r.datos.email
          }));

      if (
        correosInvalidos.length >
        0
      ) {
        throw createError(
          400,
          'Algunos correos recuperados no tienen dominio @udh.edu.pe',
          {
            correos_invalidos:
              correosInvalidos
          }
        );
      }

      const correosSet =
        new Set();

      const correosDuplicados =
        new Set();

      for (
        const r of resultados
      ) {
        const correo =
          String(
            r.datos.email
          )
            .trim()
            .toLowerCase();

        if (
          correosSet.has(
            correo
          )
        ) {
          correosDuplicados.add(
            correo
          );
        } else {
          correosSet.add(
            correo
          );
        }
      }

      if (
        correosDuplicados.size >
        0
      ) {
        throw createError(
          409,
          'La consulta devolvió correos institucionales repetidos',
          {
            correos_duplicados:
              [
                ...correosDuplicados
              ]
          }
        );
      }

      integrantesProcesados =
        resultados.map(
          (r) => ({
            trabajo_social_id:
              null,
            nombre_completo:
              r.datos
                .nombre_completo ||
              '',
            dni:
              r.datos.dni ||
              '',
            facultad:
              r.datos.facultad ||
              '',
            programa_academico:
              r.datos.programa ||
              '',
            codigo:
              r.datos.codigo ||
              r.codigoSolicitado,
            correo_institucional:
              String(
                r.datos.email
              )
                .trim()
                .toLowerCase(),
            estado:
              'NO_ATENDIDO'
          })
        );

      const incompletos =
        integrantesProcesados.filter(
          (i) =>
            !i.nombre_completo ||
            !i.dni ||
            !i.facultad ||
            !i.programa_academico ||
            !i.codigo ||
            !i.correo_institucional
        );

      if (
        incompletos.length >
        0
      ) {
        throw createError(
          400,
          'Algunos integrantes tienen datos incompletos desde la API externa',
          {
            integrantes_incompletos:
              incompletos.map(
                (i) => ({
                  codigo:
                    i.codigo,
                  nombre_completo:
                    i.nombre_completo,
                  dni:
                    i.dni,
                  facultad:
                    i.facultad,
                  programa_academico:
                    i.programa_academico,
                  correo_institucional:
                    i.correo_institucional
                })
              )
          }
        );
      }

      const codigosIntegrantes =
        integrantesProcesados
          .map(
            (i) =>
              String(
                i.codigo
              ).trim()
          )
          .filter(Boolean);

      const estudiantesGrupo = await Estudiantes.findAll({
        where: { codigo: { [Op.in]: codigosIntegrantes } },
        attributes: ['id_estudiante', 'id_usuario'], transaction: t, lock: soloConsulta ? false : t.LOCK.UPDATE
      });
      const usuariosGrupo = estudiantesGrupo.map(e => e.id_usuario).filter(Boolean);
      if (usuariosGrupo.length && await TrabajoSocialSeleccionado.findOne({
        where: { usuario_id: { [Op.in]: usuariosGrupo }, ...estadoVigente() },
        attributes: ['id'], transaction: t
      })) {
        throw createError(409, 'Uno de los integrantes ya es responsable de un trabajo social vigente.');
      }

      const coincidencias =
        await IntegranteGrupo.findAll({
          include: [grupoVigente(), incluirEstudiante({ detalle: true })],
          where: { estudiante_id: estudiantesGrupo.map(e => e.id_estudiante) },
          attributes: ['trabajo_social_id', 'estudiante_id'],
          transaction: t
        });

      const integrantesYaRegistrados = coincidencias.map(datosIntegrante);
      if (
        integrantesYaRegistrados.length >
        0
      ) {
        const conflictosCodigo = [
          ...new Set(
            integrantesYaRegistrados
              .map(
                (i) =>
                  i.codigo
              )
              .filter(Boolean)
          )
        ];

        const conflictosCorreo = [
          ...new Set(
            integrantesYaRegistrados
              .map(
                (i) =>
                  String(
                    i.correo_institucional ||
                      ''
                  )
                    .trim()
                    .toLowerCase()
              )
              .filter(Boolean)
          )
        ];

        const trabajosRelacionados = [
          ...new Set(
            integrantesYaRegistrados
              .map(
                (i) =>
                  i.trabajo_social_id
              )
              .filter(Boolean)
          )
        ];

        throw createError(
          409,
          'Algunos integrantes ya pertenecen a otro trabajo social',
          {
            codigos_conflictivos:
              conflictosCodigo,
            correos_conflictivos:
              conflictosCorreo,
            trabajos_sociales_relacionados:
              trabajosRelacionados
          }
        );
      }
    }

    if (tipoServicioSocial === 'grupal') {
      if (new Set(integrantesProcesados.map(i => String(i.codigo).trim())).size !== integrantesProcesados.length) {
        throw createError(400, 'Los integrantes deben ser estudiantes distintos.');
      }
      const limites = await validarCupo(laborSocialId, integrantesProcesados.length + 1, t, lineaAccionId);
      if (soloConsulta) {
        const lista = [
          { codigo: principal.codigo, nombre_completo: principal.nombre_estudiante },
          ...integrantesProcesados.map(({ codigo, nombre_completo }) => ({ codigo, nombre_completo }))
        ];
        await t.commit();
        return { ...limites, integrantes: lista };
      }
    }
    const nuevoRegistro =
      await TrabajoSocialSeleccionado.create(
        {
          ...await inscripcion(t),
          usuario_id:
            parseInt(usuarioId),
          programa_academico_id:
            parseInt(
              programaAcademicoId
            ),
          docente_id:
            parseInt(docenteId),
          labor_social_id:
            parseInt(
              laborSocialId
            ),
          facultad_id:
            parseInt(facultadId),
          tipo_servicio_social:
            tipoServicioSocial,
          linea_accion_id:
            parseInt(
              lineaAccionId
            )
        },
        {
          transaction: t
        }
      );

    if (
      tipoServicioSocial ===
      'grupal'
    ) {
      const integrantesFinal = [];
      for (const integrante of integrantesProcesados) {
        integrantesFinal.push(await prepararIntegrante({
          ...integrante, trabajo_social_id: nuevoRegistro.id
        }, t));
      }
      await IntegranteGrupo.bulkCreate(
        integrantesFinal,
        {
          validate: true,
          transaction: t
        }
      );
    }

    await t.commit();

    return {
      message:
        'Trabajo social creado correctamente',
      id:
        nuevoRegistro.id,
      total_integrantes:
        tipoServicioSocial ===
        'grupal'
          ? integrantesProcesados.length
          : 0
    };
  } catch (error) {
    if (!t.finished) {
      await t.rollback();
    }

    throw error;
  }
};

module.exports = {
  createTrabajoSocial: datos => procesarSolicitud(datos, false),
  revisarGrupo: datos => procesarSolicitud(datos, true)
};
