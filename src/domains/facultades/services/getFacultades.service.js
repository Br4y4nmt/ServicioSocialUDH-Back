const Facultades = require('../../../../models/Facultades');

const getFacultades = async () => {
    return await Facultades.findAll();
};

module.exports = {
    getFacultades
};