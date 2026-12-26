const { Op } = require('sequelize');
const Periodo = require('../../../models/PeriodoAcademico');
const Config = require('../../../models/SystemConfig');
const { diaPeru } = require('../cronograma/utils/plazos');

const conflicto = mensaje => Object.assign(new Error(mensaje), { status: 409 });

async function inscripcion(transaction) {
  const createdAt = new Date();
  const dia = diaPeru(createdAt);
  const periodos = await Periodo.findAll({
    attributes: ['id'], where: { inicio: { [Op.lte]: dia }, fin: { [Op.gte]: dia } },
    transaction, lock: transaction.LOCK.SHARE, limit: 2,
  });
  if (!periodos.length) throw conflicto('No hay un periodo académico vigente. Comunícate con la Oficina de SSU.');
  if (periodos.length > 1) throw conflicto('Hay periodos académicos superpuestos. La Oficina de SSU debe corregir el calendario.');
  return { createdAt, periodo_academico_id: periodos[0].id };
}

async function guardarPeriodo(id, datos) {
  return Periodo.sequelize.transaction(async transaction => {
    // Serializar cambios incluso si se crea el primer periodo del calendario.
    const bloqueo = { transaction, lock: transaction.LOCK.UPDATE };
    const config = await Config.findByPk(1, { ...bloqueo, attributes: ['id'] });
    if (!config) throw conflicto('Falta la configuración general del sistema.');
    const actual = id && await Periodo.findByPk(id, bloqueo);
    if (id && !actual) throw Object.assign(new Error('No se encontró el periodo.'), { status: 404 });
    const cruce = await Periodo.findOne({
      ...bloqueo, where: {
        inicio: { [Op.lte]: datos.fin }, fin: { [Op.gte]: datos.inicio },
        ...(id ? { id: { [Op.ne]: id } } : {}),
      },
    });
    if (cruce) throw conflicto('Las fechas coinciden con el periodo ' + cruce.nombre + '. Elige un rango sin superposición.');
    return actual ? actual.update(datos, { transaction }) : Periodo.create(datos, { transaction });
  });
}


// Solo se vinculan registros sin periodo, incluidos los anulados. Nunca se cambia createdAt.
async function regularizar() {
  const db = Periodo.sequelize;
  return db.transaction(async transaction => {
    const calendario = await Periodo.findAll({ attributes: ['id'], transaction, lock: transaction.LOCK.SHARE });
    if (!calendario.length) throw conflicto('Configura los periodos académicos antes de continuar.');
    const [, resultado] = await db.query(`
      UPDATE trabajo_social_seleccionado t
      JOIN periodos_academicos p
        ON DATE(DATE_SUB(t.createdAt, INTERVAL 5 HOUR)) BETWEEN p.inicio AND p.fin
      LEFT JOIN periodos_academicos otro
        ON otro.id <> p.id AND DATE(DATE_SUB(t.createdAt, INTERVAL 5 HOUR)) BETWEEN otro.inicio AND otro.fin
      SET t.periodo_academico_id = p.id
      WHERE t.periodo_academico_id IS NULL AND otro.id IS NULL`, { transaction });
    const [filas] = await db.query(
      'SELECT COUNT(*) AS pendientes FROM trabajo_social_seleccionado WHERE periodo_academico_id IS NULL',
      { transaction }
    );
    return { asignados: resultado.affectedRows, pendientes: Number(filas[0].pendientes) };
  });
}

module.exports = { inscripcion, guardarPeriodo, regularizar };
