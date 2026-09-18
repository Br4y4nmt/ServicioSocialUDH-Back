const fs = require('fs/promises');
const path = require('path');

const sequelize = require('../../../../config/database');
const TrabajoSocialSeleccionado = require('../../../../models/TrabajoSocialSeleccionado');
const Estudiantes = require('../../../../models/Estudiantes');
const ProgramasAcademicos = require('../../../../models/ProgramasAcademicos');
const IntegranteGrupo = require('../../../../models/IntegranteGrupo');
const CertificadoFinalMiembro = require('../../../../models/CertificadoFinalMiembro');

const {
  generarCertificadoFinalPdf,
} = require('./certificadoFinalPdf.service');

const crearError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const limpiarTexto = (value) => {
  return String(value ?? '').trim();
};

const eliminarArchivoSiExiste = async (rutaArchivo) => {
  try {
    await fs.unlink(rutaArchivo);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error(
        'Error al eliminar archivo:',
        rutaArchivo,
        error
      );
    }
  }
};

const generarCertificadoFinal = async ({ trabajoId, baseUrl }) => {
  let transaction = null;
  const archivosGenerados = [];

  try {
    const idTrabajo = Number(trabajoId);

    if (!Number.isInteger(idTrabajo) || idTrabajo <= 0) {
      throw crearError(400, 'ID de trabajo social inválido');
    }

    const trabajo = await TrabajoSocialSeleccionado.findByPk(idTrabajo);

    if (!trabajo) {
      throw crearError(404, 'Trabajo social no encontrado');
    }

    if (
      limpiarTexto(trabajo.estado_informe_final).toLowerCase() !==
      'aprobado'
    ) {
      throw crearError(
        400,
        'El informe final debe estar aprobado antes de generar el certificado'
      );
    }

    const [estudiante, programa] = await Promise.all([
      Estudiantes.findOne({
        where: {
          id_usuario: trabajo.usuario_id,
        },
      }),
      ProgramasAcademicos.findByPk(
        trabajo.programa_academico_id
      ),
    ]);

    if (!estudiante) {
      throw crearError(
        404,
        'No se encontraron los datos del estudiante'
      );
    }

    if (!programa) {
      throw crearError(
        404,
        'No se encontró el programa académico del estudiante'
      );
    }

    const esGrupal =
      limpiarTexto(trabajo.tipo_servicio_social).toLowerCase() ===
      'grupal';

    let integrantes = [];

    if (esGrupal) {
      integrantes = await IntegranteGrupo.findAll({
        where: {
          trabajo_social_id: trabajo.id,
        },
        order: [['id_integrante', 'ASC']],
      });
    }

    const certificadosAnteriores = await CertificadoFinalMiembro.findAll({
      where: {
        trabajo_id: trabajo.id,
      },
      attributes: ['nombre_archivo_pdf'],
    });

    const nombresAnteriores = certificadosAnteriores
      .map((certificado) => certificado.nombre_archivo_pdf)
      .filter(Boolean);

    if (trabajo.certificado_final) {
      nombresAnteriores.push(trabajo.certificado_final);
    }

    const directorio = path.join(
      __dirname,
      '../../../../uploads/certificados_finales'
    );

    const directorioIntegrantes = path.join(
      __dirname,
      '../../../../uploads/certificados_finales_miembros'
    );

    await Promise.all([
      fs.mkdir(directorio, { recursive: true }),
      fs.mkdir(directorioIntegrantes, { recursive: true }),
    ]);

    const timestamp = Date.now();

    const nombreCertificadoPrincipal =
      `certificado_final_${trabajo.id}_${timestamp}.pdf`;

    const urlPrincipal =
      `${baseUrl}/api/certificados-final/documento-certificado-final/${trabajo.id}`;

    const pdfPrincipal = await generarCertificadoFinalPdf({
      nombreEstudiante: estudiante.nombre_estudiante,
      nombrePrograma: programa.nombre_programa,
      urlVerificacion: urlPrincipal,
    });

    const rutaPrincipal = path.join(
      directorio,
      nombreCertificadoPrincipal
    );

    await fs.writeFile(rutaPrincipal, pdfPrincipal);
    archivosGenerados.push(rutaPrincipal);

    const certificadosIntegrantes = [];

    if (esGrupal) {
      for (const integrante of integrantes) {
        const codigo = limpiarTexto(integrante.codigo);
        const nombreCompleto = limpiarTexto(integrante.nombre_completo);
        const nombrePrograma = limpiarTexto(
          integrante.programa_academico
        );

        if (!codigo || !nombreCompleto || !nombrePrograma) {
          console.warn(
            `Integrante con datos incompletos, se omite certificado (trabajo ${trabajo.id}, codigo ${codigo || 'desconocido'})`
          );
          continue;
        }

        const nombreArchivo =
          `certificado_final_${trabajo.id}_${codigo}_${timestamp}.pdf`;

       const urlVerificacion =
       `${baseUrl}/api/certificados-final/documento-certificado-final/${trabajo.id}?codigo=${encodeURIComponent(codigo)}`;

        const pdfIntegrante = await generarCertificadoFinalPdf({
          nombreEstudiante: nombreCompleto,
          nombrePrograma,
          urlVerificacion,
        });

        const rutaArchivo = path.join(
          directorioIntegrantes,
          nombreArchivo
        );

        await fs.writeFile(rutaArchivo, pdfIntegrante);
        archivosGenerados.push(rutaArchivo);

        certificadosIntegrantes.push({
          trabajo_id: trabajo.id,
          codigo_universitario: codigo,
          nombre_archivo_pdf: nombreArchivo,
        });
      }
    }

    transaction = await sequelize.transaction();

    await CertificadoFinalMiembro.destroy({
      where: {
        trabajo_id: trabajo.id,
      },
      transaction,
    });

    if (certificadosIntegrantes.length > 0) {
      await CertificadoFinalMiembro.bulkCreate(
        certificadosIntegrantes,
        { transaction }
      );
    }

    await trabajo.update(
      {
        certificado_final: nombreCertificadoPrincipal,
      },
      {
        transaction,
      }
    );

    await transaction.commit();
    transaction = null;

    const nuevosNombres = new Set([
      nombreCertificadoPrincipal,
      ...certificadosIntegrantes.map(
        (certificado) => certificado.nombre_archivo_pdf
      ),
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
      message: 'Certificado final generado correctamente',
      trabajo_id: trabajo.id,
      certificado_final: nombreCertificadoPrincipal,
      tipo_servicio_social: trabajo.tipo_servicio_social,
      certificados_integrantes: certificadosIntegrantes.length,
    };
  } catch (error) {
    if (transaction) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error(
          'Error al revertir la transacción de certificado final:',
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
  generarCertificadoFinal,
};