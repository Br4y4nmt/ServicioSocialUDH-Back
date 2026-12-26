const { Docentes } = require('../../../../models');
const { incluirProgramaDocente, datosDocente } = require('./programaDocente');

const getDocentes = async (conContacto = false) => {
    const modelo = conContacto ? Docentes.scope('conDatosUsuario') : Docentes;
    const filas = await modelo.findAll({ include: [incluirProgramaDocente()] });
    return filas.map(datosDocente);
};

module.exports = {
    getDocentes
};