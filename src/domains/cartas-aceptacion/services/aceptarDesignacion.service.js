const fs = require('fs/promises');
const path = require('path');

const sequelize = require(
    '../../../../config/database'
);

const TrabajoSocialSeleccionado = require(
    '../../../../models/TrabajoSocialSeleccionado'
);

const Estudiantes = require(
    '../../../../models/Estudiantes'
);

const Facultades = require(
    '../../../../models/Facultades'
);

const ProgramasAcademicos = require(
    '../../../../models/ProgramasAcademicos'
);

const Docentes = require(
    '../../../../models/Docentes'
);

const IntegranteGrupo = require(
    '../../../../models/IntegranteGrupo'
);

const CartaAceptacion = require(
    '../../../../models/CartaAceptacion'
);

const {
    generarCartaAceptacionPdf
} = require(
    './cartaAceptacionPdf.service'
);

const {
    crearError,
    limpiarTexto,
    eliminarArchivoSiExiste
} = require(
    '../utils/cartaAceptacion.utils'
);

const aceptarDesignacion = async ({
    trabajoId,
    usuarioId,
    baseUrl
}) => {
    let transaction = null;

    const archivosGenerados = [];

    try {
        if (!usuarioId) {
            throw crearError(
                401,
                'Usuario no autenticado'
            );
        }

        const idTrabajo = Number(
            trabajoId
        );

        if (
            !Number.isInteger(idTrabajo) ||
            idTrabajo <= 0
        ) {
            throw crearError(
                400,
                'ID de trabajo social inválido'
            );
        }

        const trabajo =
            await TrabajoSocialSeleccionado.findByPk(
                idTrabajo
            );

        if (!trabajo) {
            throw crearError(
                404,
                'Trabajo social no encontrado'
            );
        }

        const docente =
            await Docentes.findOne({
                where: {
                    id_docente:
                        trabajo.docente_id,
                    id_usuario:
                        usuarioId
                }
            });

        if (!docente) {
            throw crearError(
                403,
                'No tienes autorización para aceptar este trabajo social'
            );
        }

        if (
            !limpiarTexto(
                docente.firma_digital
            )
        ) {
            throw crearError(
                400,
                'Debes registrar tu firma digital antes de aceptar el trabajo social'
            );
        }

        const estadoActual =
            limpiarTexto(
                trabajo.estado_plan_labor_social
            ).toLowerCase();

        if (
            estadoActual === 'aceptado' &&
            trabajo.carta_aceptacion_pdf
        ) {
            throw crearError(
                400,
                'Este trabajo social ya fue aceptado y cuenta con carta de aceptación'
            );
        }

        if (
            ![
                'pendiente',
                'rechazado',
                'aceptado'
            ].includes(estadoActual)
        ) {
            throw crearError(
                400,
                `No se puede aceptar un trabajo social en estado "${estadoActual}"`
            );
        }

        const [
            estudiante,
            facultad,
            programa
        ] = await Promise.all([
            Estudiantes.findOne({
                where: {
                    id_usuario:
                        trabajo.usuario_id
                }
            }),

            Facultades.findByPk(
                trabajo.facultad_id
            ),

            ProgramasAcademicos.findByPk(
                trabajo.programa_academico_id
            )
        ]);

        if (!estudiante) {
            throw crearError(
                404,
                'No se encontraron los datos del estudiante'
            );
        }

        if (!facultad) {
            throw crearError(
                404,
                'No se encontró la facultad del estudiante'
            );
        }

        if (!programa) {
            throw crearError(
                404,
                'No se encontró el programa académico del estudiante'
            );
        }

        const esGrupal =
            limpiarTexto(
                trabajo.tipo_servicio_social
            ).toLowerCase() === 'grupal';

        let integrantes = [];

        if (esGrupal) {
            integrantes =
                await IntegranteGrupo.findAll({
                    where: {
                        trabajo_social_id:
                            trabajo.id
                    },
                    order: [
                        [
                            'id_integrante',
                            'ASC'
                        ]
                    ]
                });

            if (
                integrantes.length === 0
            ) {
                throw crearError(
                    400,
                    'El trabajo grupal no tiene integrantes registrados'
                );
            }
        }

        const cartasAnteriores =
            await CartaAceptacion.findAll({
                where: {
                    trabajo_id:
                        trabajo.id
                },
                attributes: [
                    'nombre_archivo_pdf'
                ]
            });

        const nombresArchivosAnteriores =
            cartasAnteriores
                .map(
                    carta =>
                        carta.nombre_archivo_pdf
                )
                .filter(Boolean);

        if (
            trabajo.carta_aceptacion_pdf
        ) {
            nombresArchivosAnteriores.push(
                trabajo.carta_aceptacion_pdf
            );
        }

        const directorio = path.join(
            __dirname,
            '../../../../uploads/cartas_aceptacion'
        );

        await fs.mkdir(
            directorio,
            {
                recursive: true
            }
        );

        const timestamp =
            Date.now();

        const nombreCartaPrincipal =
            `carta_aceptacion_${trabajo.id}_${timestamp}.pdf`;

        const urlPrincipal =
            `${baseUrl}/api/cartas-aceptacion/documentos-trabajo/${trabajo.id}`;

        const pdfPrincipal =
            await generarCartaAceptacionPdf({
                nombreFacultad:
                    facultad.nombre_facultad,
                nombrePrograma:
                    programa.nombre_programa,
                nombreEstudiante:
                    estudiante.nombre_estudiante,
                nombreDocente:
                    docente.nombre_docente,
                firmaDigital:
                    docente.firma_digital,
                urlVerificacion:
                    urlPrincipal
            });

        const rutaCartaPrincipal =
            path.join(
                directorio,
                nombreCartaPrincipal
            );

        await fs.writeFile(
            rutaCartaPrincipal,
            pdfPrincipal
        );

        archivosGenerados.push(
            rutaCartaPrincipal
        );

        const cartasIntegrantes = [];

        if (esGrupal) {
            for (
                const integrante
                of integrantes
            ) {
                const codigo =
                    limpiarTexto(
                        integrante.codigo
                    );

                if (!codigo) {
                    throw crearError(
                        400,
                        'Un integrante del grupo no tiene código universitario registrado'
                    );
                }

                const nombreArchivo =
                    `carta_aceptacion_${trabajo.id}_${codigo}.pdf`;

                const idVerificacion =
                    `${trabajo.id}_${codigo}`;

                const urlVerificacion =
                    `${baseUrl}/api/cartas-aceptacion/documentos-trabajo/${idVerificacion}`;

                const pdfIntegrante =
                    await generarCartaAceptacionPdf({
                        nombreFacultad:
                            integrante.facultad,
                        nombrePrograma:
                            integrante.programa_academico,
                        nombreEstudiante:
                            integrante.nombre_completo,
                        nombreDocente:
                            docente.nombre_docente,
                        firmaDigital:
                            docente.firma_digital,
                        urlVerificacion
                    });

                const rutaArchivo =
                    path.join(
                        directorio,
                        nombreArchivo
                    );

                await fs.writeFile(
                    rutaArchivo,
                    pdfIntegrante
                );

                archivosGenerados.push(
                    rutaArchivo
                );

                cartasIntegrantes.push({
                    trabajo_id:
                        trabajo.id,
                    codigo_universitario:
                        codigo,
                    nombre_archivo_pdf:
                        nombreArchivo
                });
            }
        }

        transaction =
            await sequelize.transaction();

        await CartaAceptacion.destroy({
            where: {
                trabajo_id:
                    trabajo.id
            },
            transaction
        });

        if (
            cartasIntegrantes.length >
            0
        ) {
            await CartaAceptacion.bulkCreate(
                cartasIntegrantes,
                {
                    transaction
                }
            );
        }

        await trabajo.update(
            {
                estado_plan_labor_social:
                    'aceptado',
                carta_aceptacion_pdf:
                    nombreCartaPrincipal
            },
            {
                transaction
            }
        );

        await transaction.commit();

        transaction = null;

        const nuevosNombres =
            new Set([
                nombreCartaPrincipal,
                ...cartasIntegrantes.map(
                    carta =>
                        carta.nombre_archivo_pdf
                )
            ]);

        const archivosAnterioresUnicos =
            [
                ...new Set(
                    nombresArchivosAnteriores
                )
            ];

        for (
            const nombreArchivo
            of archivosAnterioresUnicos
        ) {
            if (
                nuevosNombres.has(
                    nombreArchivo
                )
            ) {
                continue;
            }

            const rutaAnterior =
                path.join(
                    directorio,
                    nombreArchivo
                );

            await eliminarArchivoSiExiste(
                rutaAnterior
            );
        }

        return {
            message:
                'Trabajo social aceptado y carta de aceptación generada correctamente',
            trabajo_id:
                trabajo.id,
            estado_plan_labor_social:
                'aceptado',
            carta_aceptacion_pdf:
                nombreCartaPrincipal,
            tipo_servicio_social:
                trabajo.tipo_servicio_social,
            cartas_integrantes:
                cartasIntegrantes.length
        };
    } catch (error) {
        if (transaction) {
            try {
                await transaction.rollback();
            } catch (
                rollbackError
            ) {
                console.error(
                    'Error al revertir la transacción de carta de aceptación:',
                    rollbackError
                );
            }
        }

        for (
            const rutaArchivo
            of archivosGenerados
        ) {
            await eliminarArchivoSiExiste(
                rutaArchivo
            );
        }

        throw error;
    }
};

module.exports = {
    aceptarDesignacion
};