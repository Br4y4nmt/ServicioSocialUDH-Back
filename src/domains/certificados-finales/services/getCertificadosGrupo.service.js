const CertificadoFinalMiembro = require('../../../../models/CertificadoFinalMiembro');
const listarGrupo = require('../../documentos/listarGrupo');

const getCertificadosGrupo = valor => listarGrupo(CertificadoFinalMiembro, valor);

module.exports = { getCertificadosGrupo };
