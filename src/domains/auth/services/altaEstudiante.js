const { Op } = require('sequelize');
const { ProgramasAcademicos, Estudiantes, Facultades, Usuario } = require('../../../../models');
const { getDatosAcademicosUDH } = require('../../../../services/udhservicenuevo');
const { crearUsuarioConPerfil } = require('./crearUsuarioConPerfil');

function rechazar(mensaje, statusCode = 400) {
    throw Object.assign(new Error(mensaje), { statusCode });
}

async function altaEstudiante({ codigo, whatsapp, dni }, { porCodigo = false } = {}) {
    codigo = String(codigo ?? '').trim();
    whatsapp = String(whatsapp ?? '').trim();
    if (!/^\d{10}$/.test(codigo)) rechazar('El código universitario debe tener 10 dígitos.');
    if (!/^9\d{8}$/.test(whatsapp)) rechazar('Ingresa un WhatsApp de 9 dígitos que empiece con 9.');

    if (!porCodigo) {
        const anio = codigo.startsWith('1') ? codigo.slice(1, 5) : codigo.slice(0, 4);
        if (Number(anio) < 2021) rechazar('El código debe ser 2021 en adelante.');
    }

    const datos = await getDatosAcademicosUDH(codigo);
    if (!datos) rechazar('Código inválido o no encontrado en UDH.');
    const raw = datos.raw || {};
    if (String(datos.codigo || raw.stu_codigo || codigo).trim() !== codigo) {
        rechazar('El código recibido de UDH no coincide con el ingresado. Consulta con la Oficina de SSU.');
    }

    const documento = String(datos.dni || raw.stu_dni || '').trim();
    if (!/^\d{8}$/.test(documento)) rechazar('UDH no devolvió un DNI válido. Solicita la revisión de tus datos.');
    if (!porCodigo) {
        if (String(dni ?? '').trim() !== documento) rechazar('El DNI ingresado no coincide con el del estudiante.');
        const ciclo = datos.ciclo ?? raw.stu_ciclo;
        if (ciclo != null && Number(ciclo) < 8) rechazar('Solo pueden registrarse estudiantes del ciclo 8 o superior.');
        if (await Usuario.findOne({ where: { whatsapp }, attributes: ['id_usuario'] })) {
            rechazar('El número de WhatsApp ya está registrado.', 409);
        }
    }

    const email = codigo + '@udh.edu.pe';
    const cuenta = await Usuario.findOne({
        where: { [Op.or]: [{ email }, { dni: documento }] },
        attributes: ['id_usuario']
    });
    if (cuenta) rechazar('El correo institucional o el DNI ya está registrado. Consulta con la Oficina de SSU.', 409);
    if (await Estudiantes.findOne({ where: { codigo }, attributes: ['id_estudiante'] })) {
        rechazar('El código universitario ya está registrado.', 409);
    }

    const facultad = await Facultades.findOne({
        where: { nombre_facultad: (datos.facultad || raw.stu_facultad || '').trim() }
    });
    if (!facultad) rechazar('Facultad no encontrada.');
    const programa = await ProgramasAcademicos.findOne({
        where: {
            nombre_programa: (datos.programa || raw.stu_programa || '').trim(),
            id_facultad: facultad.id_facultad
        }
    });
    if (!programa) rechazar('Programa académico no encontrado.');
    const nombre = datos.nombre_completo ||
        [raw.stu_nombres, raw.stu_apellido_paterno, raw.stu_apellido_materno].filter(Boolean).join(' ');
    if (!nombre.trim()) rechazar('UDH no devolvió el nombre del estudiante. Verifica sus datos académicos.');

    await crearUsuarioConPerfil({ email, dni: documento, whatsapp, rol_id: 3 }, Estudiantes, {
        codigo,
        nombre_estudiante: nombre.trim(),
        programa_academico_id: programa.id_programa
    });
}

module.exports = { altaEstudiante };
