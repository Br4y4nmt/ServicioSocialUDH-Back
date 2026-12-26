const { listarProgramas } = require('./cuentaPrograma');

const getProgramasByFacultad = id_facultad => listarProgramas(id_facultad);

module.exports = { getProgramasByFacultad };
