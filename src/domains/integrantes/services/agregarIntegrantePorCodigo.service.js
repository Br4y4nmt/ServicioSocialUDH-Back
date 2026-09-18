const { Op } = require('sequelize');

const IntegranteGrupo = require(
    '../../../../models/IntegranteGrupo'
);

const TrabajoSocialSeleccionado = require(
    '../../../../models/TrabajoSocialSeleccionado'
);

const Usuario = require(
    '../../../../models/Usuario'
);

const {
    getDatosAcademicosUDH
} = require(
    '../../../../services/udhservicenuevo'
);

const agregarIntegrantePorCodigo = async ({
    trabajoSocialId,
    codigo
}) => {
    const idTrabajo = Number(
        trabajoSocialId
    );

    const codigoLimpio = String(
        codigo || ''
    ).trim();

    if (
        !Number.isInteger(idTrabajo) ||
        idTrabajo <= 0
    ) {
        const error = new Error(
            'ID de trabajo social inválido'
        );

        error.statusCode = 400;
        throw error;
    }

    if (
        !codigoLimpio ||
        !/^\d+$/.test(codigoLimpio)
    ) {
        const error = new Error(
            'Código universitario inválido'
        );

        error.statusCode = 400;
        throw error;
    }

    const trabajo =
        await TrabajoSocialSeleccionado.findByPk(
            idTrabajo
        );

    if (!trabajo) {
        const error = new Error(
            'Trabajo social no encontrado'
        );

        error.statusCode = 404;
        throw error;
    }

    const estadoInforme = String(
        trabajo.estado_informe_final || ''
    )
        .trim()
        .toLowerCase();

    if (estadoInforme !== 'pendiente') {
        const error = new Error(
            'No se pueden agregar integrantes porque el informe final ya no se encuentra pendiente'
        );

        error.statusCode = 409;
        throw error;
    }

    if (!trabajo.usuario_id) {
        const error = new Error(
            'El trabajo social no tiene un estudiante principal asociado'
        );

        error.statusCode = 422;
        throw error;
    }

    const usuarioPrincipal =
        await Usuario.findByPk(
            trabajo.usuario_id,
            {
                attributes: [
                    'id_usuario',
                    'email'
                ]
            }
        );

    if (!usuarioPrincipal) {
        const error = new Error(
            'No se encontró al usuario principal del trabajo social'
        );

        error.statusCode = 404;
        throw error;
    }

    const correoPrincipal = String(
        usuarioPrincipal.email || ''
    )
        .trim()
        .toLowerCase();

    const codigoPrincipal =
        correoPrincipal.includes('@')
            ? correoPrincipal.split('@')[0]
            : '';

    if (!codigoPrincipal) {
        const error = new Error(
            'No se pudo determinar el código universitario del estudiante principal'
        );

        error.statusCode = 422;
        throw error;
    }

    if (codigoLimpio === codigoPrincipal) {
        const error = new Error(
            'El estudiante principal no puede ser agregado como integrante de su propio grupo'
        );

        error.statusCode = 409;
        throw error;
    }

    const datos =
        await getDatosAcademicosUDH(
            codigoLimpio
        );

    if (!datos) {
        const error = new Error(
            'No se encontró un estudiante con el código ingresado'
        );

        error.statusCode = 404;
        throw error;
    }

    const codigoEstudiante = String(
        datos.codigo || codigoLimpio
    ).trim();

    const correoInstitucional = String(
        datos.email ||
        `${codigoEstudiante}@udh.edu.pe`
    )
        .trim()
        .toLowerCase();

    if (
        codigoEstudiante ===
        codigoPrincipal
    ) {
        const error = new Error(
            'El estudiante principal no puede ser agregado como integrante de su propio grupo'
        );

        error.statusCode = 409;
        throw error;
    }

    const existente =
        await IntegranteGrupo.findOne({
            where: {
                trabajo_social_id:
                    idTrabajo,
                [Op.or]: [
                    {
                        codigo:
                            codigoEstudiante
                    },
                    {
                        correo_institucional:
                            correoInstitucional
                    }
                ]
            }
        });

    if (existente) {
        const error = new Error(
            'El estudiante ya pertenece a este grupo'
        );

        error.statusCode = 409;
        throw error;
    }

    const integrante =
        await IntegranteGrupo.create({
            trabajo_social_id:
                idTrabajo,
            correo_institucional:
                correoInstitucional,
            nombre_completo:
                datos.nombre_completo,
            codigo:
                codigoEstudiante,
            dni:
                datos.dni,
            facultad:
                datos.facultad,
            programa_academico:
                datos.programa
        });

    return {
        message:
            'Integrante agregado correctamente',
        integrante: {
            id_integrante:
                integrante.id_integrante,
            trabajo_social_id:
                integrante.trabajo_social_id,
            nombre_completo:
                integrante.nombre_completo,
            codigo:
                integrante.codigo,
            dni:
                integrante.dni,
            facultad:
                integrante.facultad,
            programa_academico:
                integrante.programa_academico,
            correo_institucional:
                integrante.correo_institucional,
            estado:
                integrante.estado
        }
    };
};

module.exports = {
    agregarIntegrantePorCodigo
};