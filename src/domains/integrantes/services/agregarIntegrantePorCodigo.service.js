const { incluirEstudiante, datosIntegrante } = require('./datosIntegrantes');
const { validarCupo, TOPE } = require('../../labores/services/limites.service');
const sequelize = require('../../../../config/database');
const { bloquearTrabajo, errorOperacion } = require('./bloquearTrabajo');
const { prepararIntegrante } = require('./cuentaIntegrante.service');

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
    codigo,
    codigos,
    convertirGrupal = false
}) => {
    const idTrabajo = Number(
        trabajoSocialId
    );

    const lista = convertirGrupal && codigos !== undefined ? codigos : [codigo];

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

    if (!Array.isArray(lista) || !lista.length || lista.length >= TOPE ||
        lista.some(c => typeof c !== 'string' || !/^\d{10}$/.test(c))) {
        throw errorOperacion(400, 'Ingresa códigos universitarios de 10 dígitos.');
    }
    if (new Set(lista).size !== lista.length) throw errorOperacion(400, 'Hay códigos repetidos.');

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
                attributes: ['id_usuario', 'email'],
                include: [{ association: 'perfilEstudiante', attributes: ['codigo'] }]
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

    const codigoPrincipal = usuarioPrincipal.perfilEstudiante?.codigo;

    if (!codigoPrincipal) {
        const error = new Error(
            'No se pudo determinar el código universitario del estudiante principal'
        );

        error.statusCode = 422;
        throw error;
    }

    if (convertirGrupal) await validarCupo(trabajo.labor_social_id, lista.length + 1);
    const alumnos = await Promise.all(lista.map(c => consultarAlumno(c, codigoPrincipal, correoPrincipal)));

    // La consulta externa ya terminó. Validar otra vez bajo bloqueo antes de escribir.
    const integrantes = await sequelize.transaction({ isolationLevel: 'READ COMMITTED' }, async transaction => {
        const actual = await bloquearTrabajo(idTrabajo, convertirGrupal ? 'individual' : 'grupal', transaction);
        if (actual.usuario_id !== trabajo.usuario_id) {
            throw errorOperacion(409, 'El responsable cambió. Actualiza la lista de trabajos.');
        }
        const cantidad = await IntegranteGrupo.count({
            where: { trabajo_social_id: idTrabajo }, transaction
        });
        if (convertirGrupal && cantidad) {
            throw errorOperacion(409, 'El trabajo individual ya tiene integrantes asociados. Revisa el registro.');
        }
        await validarCupo(actual.labor_social_id, 1 + cantidad + alumnos.length, transaction, null, convertirGrupal);
        const nuevos = [];
        for (const alumno of alumnos) {
            const { codigoEstudiante, correoInstitucional, datos } = alumno;
            const registro = await prepararIntegrante({
                trabajo_social_id: idTrabajo,
                correo_institucional: correoInstitucional,
                nombre_completo: datos.nombre_completo,
                codigo: codigoEstudiante,
                dni: datos.dni,
                facultad: datos.facultad,
                programa_academico: datos.programa
            }, transaction);
            const fila = await IntegranteGrupo.create(registro, { transaction });
            nuevos.push(fila.id_integrante);
        }
        if (convertirGrupal) {
            await actual.update({ tipo_servicio_social: 'grupal' }, { transaction });
        }
        const filas = await IntegranteGrupo.findAll({
            where: { id_integrante: nuevos }, include: [incluirEstudiante({ detalle: true })],
            order: [['id_integrante', 'ASC']], transaction
        });
        return filas.map(datosIntegrante);
    });
    return {
        message: convertirGrupal ? 'Trabajo cambiado a grupal.' : 'Integrante agregado correctamente',
        integrante: integrantes[0],
        integrantes
    };
};

async function consultarAlumno(codigoLimpio, codigoPrincipal, correoPrincipal) {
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

    if (correoInstitucional === correoPrincipal) {
        throw errorOperacion(409, 'El responsable no puede ser integrante de su propio grupo.');
    }
    if (codigoEstudiante !== codigoLimpio || !datos.nombre_completo || !datos.dni ||
        !datos.facultad || !datos.programa) {
        throw errorOperacion(422, 'Los datos académicos del estudiante están incompletos o no coinciden.');
    }

    return { codigoEstudiante, correoInstitucional, datos };
}

module.exports = { agregarIntegrantePorCodigo };
