const {
    ProgramasAcademicos,
    Estudiantes,
    Facultades,
    Usuario
} = require('../../../../models');

const { getDatosAcademicosUDH } = require('../../../../services/udhservicenuevo');

const registerStudentByCode = async ({ codigo, whatsapp }) => {
    if (!codigo || !whatsapp) {
        const error = new Error('Faltan datos requeridos');
        error.statusCode = 400;
        throw error;
    }

    if (codigo.length !== 10) {
        const error = new Error('El código debe tener exactamente 10 dígitos');
        error.statusCode = 400;
        throw error;
    }

    const data = await getDatosAcademicosUDH(codigo);

    if (!data) {
        const error = new Error('Código inválido o no encontrado en UDH');
        error.statusCode = 400;
        throw error;
    }

    const email = `${codigo}@udh.edu.pe`;

    const existingUser = await Usuario.findOne({
        where: { email }
    });

    if (existingUser) {
        const error = new Error('El código ya está registrado');
        error.statusCode = 409;
        throw error;
    }

    const facultadNombre = (
        data.facultad ||
        (data.raw && data.raw.stu_facultad) ||
        ''
    ).trim();

    const facultad = await Facultades.findOne({
        where: { nombre_facultad: facultadNombre }
    });

    if (!facultad) {
        const error = new Error('Facultad no encontrada');
        error.statusCode = 400;
        throw error;
    }

    const programaNombre = (
        data.programa ||
        (data.raw && data.raw.stu_programa) ||
        ''
    ).trim();

    const programa = await ProgramasAcademicos.findOne({
        where: {
            nombre_programa: programaNombre,
            id_facultad: facultad.id_facultad
        }
    });

    if (!programa) {
        const error = new Error('Programa académico no encontrado');
        error.statusCode = 400;
        throw error;
    }

    const udhDni = data.dni || (
        data.raw && data.raw.stu_dni
    );

    const nombreCompleto = data.nombre_completo || (
        data.raw &&
        `${data.raw.stu_nombres || ''} ${data.raw.stu_apellido_paterno || ''} ${data.raw.stu_apellido_materno || ''}`
    ).trim();

    const nuevoUsuario = await Usuario.create({
        email,
        dni: udhDni,
        whatsapp,
        password: '',
        rol_id: 3
    });

    await Estudiantes.create({
        nombre_estudiante: nombreCompleto,
        dni: udhDni,
        email,
        celular: whatsapp,
        facultad_id: facultad.id_facultad,
        programa_academico_id: programa.id_programa,
        id_usuario: nuevoUsuario.id_usuario,
        codigo: data.codigo || (
            data.raw && data.raw.stu_codigo
        ) || codigo
    });

    return {
        message: 'Estudiante registrado correctamente'
    };
};

module.exports = {
    registerStudentByCode
};