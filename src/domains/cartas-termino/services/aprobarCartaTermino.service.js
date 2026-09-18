const fs = require('fs/promises');
const path = require('path');

const sequelize = require('../../../../config/database');
const TrabajoSocialSeleccionado = require('../../../../models/TrabajoSocialSeleccionado');
const Estudiantes = require('../../../../models/Estudiantes');
const Facultades = require('../../../../models/Facultades');
const ProgramasAcademicos = require('../../../../models/ProgramasAcademicos');
const LaboresSociales = require('../../../../models/LaboresSociales');
const Docentes = require('../../../../models/Docentes');
const IntegranteGrupo = require('../../../../models/IntegranteGrupo');
const CartaTermino = require('../../../../models/CartaTermino');

const { generarCartaTerminoPdf } = require('./cartaTerminoPdf.service');

const {
  crearError,
  limpiarTexto,
  eliminarArchivoSiExiste,
} = require('../utils/cartaTermino.utils');

const aprobarCartaTermino = async ({ trabajoId, usuarioId, baseUrl }) => {
  let transaction = null;
  const archivosGenerados = [];

  try {
    if (!usuarioId) {
      throw crearError(401, 'Usuario no autenticado');
    }

    const idTrabajo = Number(trabajoId);

    if (!Number.isInteger(idTrabajo) || idTrabajo <= 0) {
      throw crearError(400, 'ID de trabajo social inválido');
    }

    const trabajo = await TrabajoSocialSeleccionado.findByPk(idTrabajo);

    if (!trabajo) {
      throw crearError(404, 'Trabajo social no encontrado');
    }

    const docente = await Docentes.findOne({
      where: {
        id_docente: trabajo.docente_id,
        id_usuario: usuarioId,
      },
    });

    if (!docente) {
      throw crearError(
        403,
        'No tienes autorización para aprobar esta solicitud de término'
      );
    }

    if (!limpiarTexto(docente.firma_digital)) {
      throw crearError(
        400,
        'Debes registrar tu firma digital antes de aprobar la carta de término'
      );
    }

    if (trabajo.solicitud_termino !== 'solicitada') {
      throw crearError(
        400,
        'No existe una solicitud de carta de término pendiente de aprobación'
      );
    }

    const [estudiante, facultad, programa, laborSocial] = await Promise.all([
      Estudiantes.findOne({
        where: {
          id_usuario: trabajo.usuario_id,
        },
      }),
      Facultades.findByPk(trabajo.facultad_id),
      ProgramasAcademicos.findByPk(trabajo.programa_academico_id),
      LaboresSociales.findByPk(trabajo.labor_social_id),
    ]);

    if (!estudiante) {
      throw crearError(404, 'No se encontraron los datos del estudiante');
    }

    if (!facultad) {
      throw crearError(404, 'No se encontró la facultad del estudiante');
    }

    if (!programa) {
      throw crearError(
        404,
        'No se encontró el programa académico del estudiante'
      );
    }

    if (!laborSocial) {
      throw crearError(404, 'No se encontró la labor social');
    }

    const esGrupal =
      limpiarTexto(trabajo.tipo_servicio_social).toLowerCase() === 'grupal';

    let integrantes = [];

    if (esGrupal) {
      integrantes = await IntegranteGrupo.findAll({
        where: {
          trabajo_social_id: trabajo.id,
        },
        order: [['id_integrante', 'ASC']],
      });

      if (integrantes.length === 0) {
        throw crearError(
          400,
          'El trabajo grupal no tiene integrantes registrados'
        );
      }
    }

    const cartasAnteriores = await CartaTermino.findAll({
      where: {
        trabajo_id: trabajo.id,
      },
      attributes: ['nombre_archivo_pdf'],
    });

    const nombresAnteriores = cartasAnteriores
      .map((carta) => carta.nombre_archivo_pdf)
      .filter(Boolean);

    if (trabajo.carta_termino_pdf) {
      nombresAnteriores.push(trabajo.carta_termino_pdf);
    }

    const directorio = path.join(
      __dirname,
      '../../../../uploads/cartas_termino'
    );

    const directorioIntegrantes = path.join(
      __dirname,
      '../../../../uploads/cartas_termino_integrantes'
    );

    await Promise.all([
      fs.mkdir(directorio, { recursive: true }),
      fs.mkdir(directorioIntegrantes, { recursive: true }),
    ]);

    const timestamp = Date.now();
    const nombreCartaPrincipal =
      `carta_termino_${trabajo.id}_${timestamp}.pdf`;

    const urlPrincipal =
      `${baseUrl}/api/trabajo-social/documento-termino/${trabajo.id}`;

    const pdfPrincipal = await generarCartaTerminoPdf({
      nombreEstudiante: estudiante.nombre_estudiante,
      nombrePrograma: programa.nombre_programa,
      nombreFacultad: facultad.nombre_facultad,
      nombreLabor: laborSocial.nombre_labores,
      nombreDocente: docente.nombre_docente,
      firmaDigital: docente.firma_digital,
      urlVerificacion: urlPrincipal,
    });

    const rutaPrincipal = path.join(directorio, nombreCartaPrincipal);

    await fs.writeFile(rutaPrincipal, pdfPrincipal);
    archivosGenerados.push(rutaPrincipal);

    const cartasIntegrantes = [];

    if (esGrupal) {
      for (const integrante of integrantes) {
        const codigo = limpiarTexto(integrante.codigo);
        const nombreCompleto = limpiarTexto(integrante.nombre_completo);
        const nombreFacultad = limpiarTexto(integrante.facultad);
        const nombrePrograma = limpiarTexto(integrante.programa_academico);

        if (!codigo) {
          throw crearError(
            400,
            'Un integrante del grupo no tiene código universitario registrado'
          );
        }

        if (!nombreCompleto) {
          throw crearError(
            400,
            `El integrante ${codigo} no tiene nombre registrado`
          );
        }

        if (!nombreFacultad) {
          throw crearError(
            400,
            `El integrante ${codigo} no tiene facultad registrada`
          );
        }

        if (!nombrePrograma) {
          throw crearError(
            400,
            `El integrante ${codigo} no tiene programa académico registrado`
          );
        }

        const nombreArchivo =
          `carta_termino_${trabajo.id}_${codigo}_${timestamp}.pdf`;

        const urlVerificacion =
          `${baseUrl}/api/trabajo-social/documento-termino/${trabajo.id}?codigo=${encodeURIComponent(codigo)}`;

        const pdfIntegrante = await generarCartaTerminoPdf({
          nombreEstudiante: nombreCompleto,
          nombrePrograma,
          nombreFacultad,
          nombreLabor: laborSocial.nombre_labores,
          nombreDocente: docente.nombre_docente,
          firmaDigital: docente.firma_digital,
          urlVerificacion,
        });

        const rutaArchivo = path.join(
          directorioIntegrantes,
          nombreArchivo
        );

        await fs.writeFile(rutaArchivo, pdfIntegrante);
        archivosGenerados.push(rutaArchivo);

        cartasIntegrantes.push({
          trabajo_id: trabajo.id,
          codigo_universitario: codigo,
          nombre_archivo_pdf: nombreArchivo,
        });
      }
    }

    transaction = await sequelize.transaction();

    await CartaTermino.destroy({
      where: {
        trabajo_id: trabajo.id,
      },
      transaction,
    });

    if (cartasIntegrantes.length > 0) {
      await CartaTermino.bulkCreate(cartasIntegrantes, {
        transaction,
      });
    }

    await trabajo.update(
      {
        solicitud_termino: 'aprobada',
        carta_termino_pdf: nombreCartaPrincipal,
      },
      {
        transaction,
      }
    );

    await transaction.commit();
    transaction = null;

    const nuevosNombres = new Set([
      nombreCartaPrincipal,
      ...cartasIntegrantes.map((carta) => carta.nombre_archivo_pdf),
    ]);

    const nombresAnterioresUnicos = [...new Set(nombresAnteriores)];

    for (const nombreArchivo of nombresAnterioresUnicos) {
      if (nuevosNombres.has(nombreArchivo)) {
        continue;
      }

      await eliminarArchivoSiExiste(
        path.join(directorio, nombreArchivo)
      );

      await eliminarArchivoSiExiste(
        path.join(directorioIntegrantes, nombreArchivo)
      );
    }

    return {
      message: 'Carta de término aprobada y generada correctamente',
      trabajo_id: trabajo.id,
      solicitud_termino: 'aprobada',
      carta_termino_pdf: nombreCartaPrincipal,
      tipo_servicio_social: trabajo.tipo_servicio_social,
      cartas_integrantes: cartasIntegrantes.length,
    };
  } catch (error) {
    if (transaction) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error(
          'Error al revertir la transacción de carta de término:',
          rollbackError
        );
      }
    }

    for (const rutaArchivo of archivosGenerados) {
      await eliminarArchivoSiExiste(rutaArchivo);
    }

    throw error;
  }
};

module.exports = {
  aprobarCartaTermino,
};