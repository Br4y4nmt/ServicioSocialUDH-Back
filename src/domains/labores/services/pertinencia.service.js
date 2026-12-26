const { ProgramasAcademicos, LaborPrograma } = require('../../../../models');

const incluirProgramas = () => ({
  association: 'programasRelacionados',
  attributes: ['id_programa', 'nombre_programa'],
  through: { attributes: [] }
});

function invalido(message) {
  throw Object.assign(new Error(message), { statusCode: 400 });
}

async function guardarPertinencia(labor, datos, transaction) {
  if (datos === undefined) return;
  const tipo = datos?.tipo;
  const ids = datos?.programas;
  if (!['sin_clasificar', 'especifica', 'transversal'].includes(tipo) || !Array.isArray(ids) ||
      ids.some(id => !Number.isSafeInteger(id) || id <= 0) || new Set(ids).size !== ids.length) {
    invalido('La clasificación o la lista de programas es inválida.');
  }
  if ((tipo === 'especifica') !== (ids.length > 0)) {
    invalido('Selecciona programas únicamente para la clasificación específica y elige al menos uno.');
  }
  if (ids.length) {
    const programas = await ProgramasAcademicos.findAll({
      attributes: ['id_programa'], where: { id_programa: ids }, transaction, lock: transaction.LOCK.SHARE
    });
    if (programas.length !== ids.length) invalido('Uno de los programas seleccionados ya no existe.');
  }
  await labor.update({ tipo_pertinencia: tipo }, { transaction });
  await LaborPrograma.destroy({ where: { labor_social_id: labor.id_labores }, transaction });
  if (ids.length) await LaborPrograma.bulkCreate(ids.map(programa_academico_id => ({
    labor_social_id: labor.id_labores, programa_academico_id
  })), { transaction });
}

module.exports = { guardarPertinencia, incluirProgramas };
