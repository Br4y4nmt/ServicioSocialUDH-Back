const { incluirEstudiante, datosIntegrante } = require('./datosIntegrantes');
const { incluirProgramas } = require('../../labores/services/pertinencia.service');
const { TrabajoSocialSeleccionado, Docentes, Estudiantes, LaboresSociales, ProgramasAcademicos } = require('../../../../models');

async function resumenDocente(id, usuarioId) {
    const trabajo = await TrabajoSocialSeleccionado.findOne({
        where: { id, tipo_servicio_social: 'grupal' },
        attributes: ['id', 'programa_academico_id'],
        include: [
            { model: Docentes, required: true, where: { id_usuario: usuarioId }, attributes: [] },
            { model: Estudiantes, attributes: ['nombre_estudiante'],
              include: [{ association: 'Usuario', attributes: ['email'] }] },
            { model: LaboresSociales, attributes: ['min_integrantes', 'max_integrantes', 'tipo_pertinencia'], include: [incluirProgramas()] },
            { association: 'integrantes', include: [incluirEstudiante({ detalle: true })],
              attributes: ['estudiante_id', 'id_integrante'] }
        ],
        order: [['integrantes', 'id_integrante', 'ASC']]
    });
    if (!trabajo) {
        throw Object.assign(new Error('No se encontró el grupo asignado al docente.'), { statusCode: 404 });
    }
    const programas = await ProgramasAcademicos.findAll({ attributes: ['id_programa', 'nombre_programa'] });
    const nombres = new Map(programas.map(p => [p.id_programa, p.nombre_programa]));
    return {
        labor: trabajo.LaboresSociale,
        minimo: trabajo.LaboresSociale?.min_integrantes,
        maximo: trabajo.LaboresSociale?.max_integrantes,
        estudiantes: [
            { nombre: trabajo.Estudiante?.nombre_estudiante, correo: trabajo.Estudiante?.Usuario?.email, responsable: true,
                programaId: trabajo.programa_academico_id, programa: nombres.get(trabajo.programa_academico_id) },
            ...trabajo.integrantes.map(fila => {
                const i = datosIntegrante(fila);
                const programaId = fila.estudiante.programa_academico_id;
                return { nombre: i.nombre_completo, correo: i.correo_institucional, programaId,
                    programa: nombres.get(programaId) || i.programa_academico };
            })
        ]
    };
}

const IntegranteGrupo = require(
    '../../../../models/IntegranteGrupo'
);

const getIntegrantesByTrabajo = async (
    trabajoSocialId, docenteUsuarioId
) => {
    const idTrabajo = Number(
        trabajoSocialId
    );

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

    if (docenteUsuarioId !== undefined) return resumenDocente(idTrabajo, docenteUsuarioId);

    const integrantes =
        await IntegranteGrupo.findAll({
            where: {
                trabajo_social_id: idTrabajo
            },
            include: [incluirEstudiante({ detalle: true })],
            attributes: ['estudiante_id', 'id_integrante', 'trabajo_social_id', 'estado'],
            order: [
                [
                    'id_integrante',
                    'ASC'
                ]
            ]
        });

    if (!integrantes.length) {
        const error = new Error(
            'No hay integrantes registrados'
        );

        error.statusCode = 404;
        throw error;
    }

    return integrantes.map(fila => {
        const { nombre_completo: nombre, correo_institucional: correo, ...resto } = datosIntegrante(fila);
        return { ...resto, nombre, correo };
    });
};

module.exports = {
    getIntegrantesByTrabajo
};