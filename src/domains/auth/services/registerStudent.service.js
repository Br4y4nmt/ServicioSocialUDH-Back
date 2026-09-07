const { ProgramasAcademicos, Estudiantes, Facultades, Usuario } = require('../../../../models');
const SystemConfig = require('../../../../models/SystemConfig');
const { getDatosAcademicosUDH } = require('../../../../services/udhservicenuevo');

const registerStudent = async ({ codigo, dni, whatsapp }) => {
    if (!codigo || !dni || !whatsapp) {
        const error = new Error('Faltan datos requeridos');
        error.statusCode = 400;
        throw error;
    }

    const config = await SystemConfig.findByPk(1);

    if (!config || Number(config.registro_habilitado) === 0) {
        const error = new Error('El registro de estudiantes está deshabilitado temporalmente');
        error.statusCode = 403;
        throw error;
    }

    const codigoStr = String(codigo).trim();
    let anioStr;

    if (codigoStr.startsWith('1') && codigoStr.length >= 5) {
        anioStr = codigoStr.substring(1, 5);
    } else if (codigoStr.length >= 4) {
        anioStr = codigoStr.substring(0, 4);
    } else {
        const error = new Error('Código inválido');
        error.statusCode = 400;
        throw error;
    }

    const anio = parseInt(anioStr, 10);

    if (isNaN(anio) || anio < 2021) {
        const error = new Error('El código debe ser 2021 en adelante');
        error.statusCode = 400;
        throw error;
    }

    const data = await getDatosAcademicosUDH(codigo);

    if (!data) {
        const error = new Error('Código inválido o no encontrado');
        error.statusCode = 400;
        throw error;
    }

    const udhDni = data.dni || (data.raw && data.raw.stu_dni);

    if (dni !== udhDni) {
        const error = new Error('El DNI ingresado no coincide con el DNI del estudiante');
        error.statusCode = 400;
        throw error;
    }

    const udhCiclo = data.ciclo || (data.raw && data.raw.stu_ciclo);

    if (udhCiclo !== null && udhCiclo !== undefined && Number(udhCiclo) < 8) {
        const error = new Error('Solo pueden registrarse estudiantes del ciclo 8 o superior');
        error.statusCode = 400;
        throw error;
    }

    const existingWhatsapp = await Usuario.findOne({
        where: { whatsapp: String(whatsapp).trim() }
    });

    if (existingWhatsapp) {
        const error = new Error('El número de WhatsApp ya está registrado');
        error.statusCode = 409;
        throw error;
    }

    const email = `${codigo}@udh.edu.pe`;

    const existingUser = await Usuario.findOne({
        where: { email }
    });

    if (existingUser) {
        const error = new Error('El correo ya está registrado');
        error.statusCode = 409;
        throw error;
    }

    const facultadNombre = (data.facultad || (data.raw && data.raw.stu_facultad) || '').trim();

    const facultad = await Facultades.findOne({
        where: { nombre_facultad: facultadNombre }
    });

    if (!facultad) {
        const error = new Error('Facultad no encontrada');
        error.statusCode = 400;
        throw error;
    }

    const programaNombre = (data.programa || (data.raw && data.raw.stu_programa) || '').trim();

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

    const nuevoUsuario = await Usuario.create({
        email,
        dni,
        whatsapp,
        password: '',
        rol_id: 3
    });

    const nombreCompleto = data.nombre_completo || (
        data.raw &&
        `${data.raw.stu_nombres || ''} ${data.raw.stu_apellido_paterno || ''} ${data.raw.stu_apellido_materno || ''}`
    ).trim();

    await Estudiantes.create({
        nombre_estudiante: nombreCompleto,
        dni,
        email,
        celular: whatsapp,
        facultad_id: facultad.id_facultad,
        programa_academico_id: programa.id_programa,
        id_usuario: nuevoUsuario.id_usuario,
        codigo: data.codigo || codigo
    });

    return {
        message: 'Usuario y estudiante registrados correctamente'
    };
};

module.exports = { registerStudent };