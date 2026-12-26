const { randomUUID } = require('node:crypto');
const { QueryTypes } = require('sequelize');
const db = require('../../../config/database');

// Las filas solo contienen referencias y estado de entrega. Cada ciclo vuelve
// a consultar los pendientes actuales para descartar trámites ya resueltos.
async function disponibles(lista) {
  const unicos = new Map(lista.map(a => [a.clave, a]));
  const claves = [...unicos.keys()];
  for (let i = 0; i < claves.length; i += 500) {
    const procesados = await db.query(`SELECT clave FROM envios_correo_ssu
      WHERE clave IN (:claves) AND (enviado_en IS NOT NULL OR ultimo_error IN ('ENVIANDO','INCIERTO') OR proximo_intento > UTC_TIMESTAMP())`,
      { replacements: { claves: claves.slice(i, i + 500) }, type: QueryTypes.SELECT });
    for (const fila of procesados) unicos.delete(fila.clave);
  }
  return [...unicos.values()];
}

async function reservar(avisos) {
  const reserva = randomUUID();
  const claves = avisos.map(a => a.clave).sort();
  const valores = avisos.map(a => [a.clave, a.usuario, a.tipo, a.trabajo, a.actividad, '2000-01-01 00:00:00']);
  return db.transaction(async transaction => {
    await db.query(`INSERT INTO envios_correo_ssu
      (clave, usuario_id, tipo, trabajo_id, actividad_id, proximo_intento)
      VALUES :valores ON DUPLICATE KEY UPDATE clave=clave`,
    { replacements: { valores }, transaction });
    await db.query(`UPDATE envios_correo_ssu SET reserva=:reserva, intentos=intentos+1,
      proximo_intento=DATE_ADD(UTC_TIMESTAMP(), INTERVAL 10 MINUTE)
      WHERE clave IN (:claves) AND enviado_en IS NULL AND COALESCE(ultimo_error, '') NOT IN ('ENVIANDO','INCIERTO') AND proximo_intento <= UTC_TIMESTAMP()`,
    { replacements: { reserva, claves }, transaction });
    const filas = await db.query('SELECT clave FROM envios_correo_ssu WHERE reserva=:reserva',
      { replacements: { reserva }, transaction, type: QueryTypes.SELECT });
    const propias = new Set(filas.map(f => f.clave));
    return { reserva, filas: avisos.filter(a => propias.has(a.clave)) };
  });
}

// Una reserva que no llegó a SMTP puede volver a intentarse tras vencer.
// Una entrega iniciada sin confirmación requiere comprobar el buzón antes de repetirla.
async function iniciarEnvio(reserva, cantidad) {
  return db.transaction(async transaction => {
    const filas = await db.query(`SELECT clave FROM envios_correo_ssu
      WHERE reserva=:reserva AND enviado_en IS NULL AND proximo_intento > UTC_TIMESTAMP()
      AND COALESCE(ultimo_error,'') NOT IN ('ENVIANDO','INCIERTO') FOR UPDATE`,
    { replacements: { reserva }, type: QueryTypes.SELECT, transaction });
    if (!cantidad || filas.length !== cantidad) return false;
    await db.query(`UPDATE envios_correo_ssu SET ultimo_error='ENVIANDO',
      proximo_intento=DATE_ADD(UTC_TIMESTAMP(), INTERVAL 10 MINUTE) WHERE reserva=:reserva`,
    { replacements: { reserva }, transaction });
    return true;
  });
}

async function recuperarInterrumpidos() {
  await db.query(`UPDATE envios_correo_ssu SET ultimo_error='INCIERTO', reserva=NULL
    WHERE enviado_en IS NULL AND ultimo_error='ENVIANDO' AND proximo_intento <= UTC_TIMESTAMP()`);
}

async function finalizar(reserva, fallo) {
  const cambio = fallo
    ? 'ultimo_error=:fallo, proximo_intento=TIMESTAMPADD(MINUTE, LEAST(1440, 10 * POW(2, LEAST(intentos-1, 8))), UTC_TIMESTAMP())'
    : 'enviado_en=UTC_TIMESTAMP(), ultimo_error=NULL';
  await db.query('UPDATE envios_correo_ssu SET reserva=NULL, ' + cambio + ' WHERE reserva=:reserva',
    { replacements: { reserva, fallo: fallo || null } });
}

module.exports = { disponibles, reservar, iniciarEnvio, recuperarInterrumpidos, finalizar };
