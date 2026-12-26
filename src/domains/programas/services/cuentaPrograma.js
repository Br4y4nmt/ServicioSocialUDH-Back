const { Usuario, ProgramasAcademicos, Facultades } = require('../../../../models');

const ROL_PROGRAMA = 4;

function errorPrograma(statusCode, message) {
    return Object.assign(new Error(message), { statusCode });
}

function validarCorreo(valor) {
    const email = typeof valor === 'string' ? valor.trim().toLowerCase() : '';
    if (!/^[^@\s]+@(udh\.edu\.pe|gmail\.com)$/.test(email)) {
        throw errorPrograma(400, 'El correo debe ser @udh.edu.pe o @gmail.com');
    }
    return email;
}

async function guardarPrograma(operacion) {
    try {
        return await ProgramasAcademicos.sequelize.transaction(operacion);
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') {
            throw errorPrograma(409, 'El correo o DNI ya está registrado en otra cuenta.');
        }
        if (error.name === 'SequelizeForeignKeyConstraintError') {
            throw errorPrograma(400, 'Verifica que la facultad seleccionada exista.');
        }
        throw error;
    }
}

async function listarProgramas(id_facultad) {
    const include = [{
        model: Usuario, attributes: ['email'], required: false, where: { rol_id: ROL_PROGRAMA }
    }];
    if (id_facultad === undefined) {
        include.push({ model: Facultades, attributes: ['id_facultad', 'nombre_facultad'] });
    }
    const filas = await ProgramasAcademicos.findAll({
        where: id_facultad === undefined ? {} : { id_facultad },
        include
    });
    return filas.map(fila => {
        const { Usuario: cuenta, ...programa } = fila.get({ plain: true });
        return { ...programa, email: cuenta?.email ?? null };
    });
}

module.exports = { ROL_PROGRAMA, errorPrograma, validarCorreo, guardarPrograma, listarProgramas };
