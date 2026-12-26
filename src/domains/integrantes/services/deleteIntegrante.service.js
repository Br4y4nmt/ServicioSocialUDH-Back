const { incluirEstudiante, datosConIdEstudiante } = require('./datosIntegrantes');
const sequelize = require('../../../../config/database');
const IntegranteGrupo = require('../../../../models/IntegranteGrupo');
const Estudiantes = require('../../../../models/Estudiantes');
const Procedimiento = require('../../../../models/ProcedimientoSSU');
const CartaAceptacion = require('../../../../models/CartaAceptacion');
const CartaTermino = require('../../../../models/CartaTermino');
const Certificado = require('../../../../models/CertificadoFinalMiembro');
const { bloquearTrabajo, errorOperacion } = require('./bloquearTrabajo');
const { limitesLabor } = require('../../labores/services/limites.service');

function obligatorio(valor, campo, maximo) {
  if (typeof valor !== 'string' || !valor.trim() || valor.trim().length > maximo) {
    throw errorOperacion(400, 'Completa ' + campo + ' (máximo ' + maximo + ' caracteres).');
  }
  return valor.trim();
}

async function deleteIntegrante(trabajoId, integranteId, opciones = {}) {
  const { convertirIndividual = false, gestorId } = opciones;
  const id = Number(trabajoId);
  const miembroId = Number(integranteId);
  if (![id, miembroId, Number(gestorId)].every(n => Number.isSafeInteger(n) && n > 0)) {
    throw errorOperacion(400, 'Trabajo, integrante o gestor inválido.');
  }
  const motivo = obligatorio(opciones.motivo, 'el motivo del retiro', 1000);
  const autorizacion = obligatorio(opciones.autorizacion, 'la referencia de la autorización', 255);

  return sequelize.transaction(async transaction => {
    const trabajo = await bloquearTrabajo(id, 'grupal', transaction);
    const filas = await IntegranteGrupo.findAll({
      include: [incluirEstudiante()],
      where: { trabajo_social_id: id }, transaction, lock: transaction.LOCK.UPDATE,
    });
    const integrantes = filas.map(datosConIdEstudiante);
    const integrante = integrantes.find(i => i.id_integrante === miembroId);
    if (!integrante) throw errorOperacion(404, 'El integrante ya no pertenece a este grupo.');
    const codigo = String(integrante.codigo || '').trim();
    const responsable = await Estudiantes.findOne({
      where: { id_usuario: trabajo.usuario_id }, attributes: ['codigo', 'nombre_estudiante'], transaction,
    });
    if (!codigo || !responsable?.codigo || String(responsable.codigo).trim() === codigo ||
        integrantes.some(i => i !== integrante && String(i.codigo).trim() === codigo)) {
      throw errorOperacion(409, 'No se pudo distinguir al integrante del resto del grupo. Revisa los códigos.');
    }

    if (convertirIndividual) {
      if (integrantes.length !== 1) throw errorOperacion(409, 'Para pasar a individual debe quedar un solo integrante adicional.');
      await trabajo.update({ tipo_servicio_social: 'individual' }, { transaction });
    } else {
      if (integrantes.length === 1) throw errorOperacion(409, 'Debes cambiar el trabajo a individual para retirar al último integrante.');
      const labor = await limitesLabor(trabajo.labor_social_id, transaction);
      // Tras el retiro queda el responsable y un integrante adicional menos.
      if (integrantes.length < labor.min_integrantes) {
        throw errorOperacion(409, 'El retiro dejaría al grupo por debajo del mínimo de ' + labor.min_integrantes + ' estudiantes.');
      }
    }

    const documentos = {};
    const where = { trabajo_id: id, estudiante_id: integrante.estudiante_id };
    for (const [tipo, modelo] of Object.entries({ aceptacion: CartaAceptacion, termino: CartaTermino, certificado: Certificado })) {
      const filas = await modelo.findAll({ where, attributes: ['nombre_archivo_pdf'], transaction });
      documentos[tipo] = filas.map(f => f.nombre_archivo_pdf);
      if (filas.length) await modelo.destroy({ where, transaction });
    }
    await Procedimiento.create({
      tipo: 'retiro_integrante', trabajo_social_id: id, gestor_id: gestorId, motivo, autorizacion,
      detalle: {
        integrante_id: miembroId, codigo, nombre: integrante.nombre_completo,
        responsable: responsable.nombre_estudiante, codigo_responsable: responsable.codigo,
        modalidad_final: trabajo.tipo_servicio_social, total_anterior: integrantes.length + 1,
        total_final: integrantes.length, documentos,
      },
    }, { transaction });
    await filas.find(i => i.id_integrante === miembroId).destroy({ transaction });
    return {
      message: convertirIndividual ? 'Integrante retirado. El trabajo pasó a individual.' : 'Retiro registrado correctamente.',
      integrante_eliminado: { id_integrante: miembroId, trabajo_social_id: id, codigo },
      cartas_aceptacion_eliminadas: documentos.aceptacion.length,
    };
  });
}

module.exports = { deleteIntegrante };
