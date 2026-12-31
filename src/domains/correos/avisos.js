const { createHash } = require('node:crypto');
const Foto = require('../../../models/EvidenciaActividad');
const { Op, QueryTypes } = require('sequelize');
const db = require('../../../config/database');
const Actividad = require('../../../models/CronogramaActividad');
const { plazosVigentes } = require('../cronograma/services/plazosVigentes');
const { plazoActual, diaPeru } = require('../cronograma/utils/plazos');
const { obtenerFechaCalendario } = require('../cronograma/utils/fechas.util');
const { pendientes } = require('../reportes/pendientes');

const formato = new Intl.DateTimeFormat('es-PE', {
  timeZone: 'America/Lima', dateStyle: 'short', timeStyle: 'short',
});
const tiposPdf = { aceptacion: 'carta de aceptación', termino: 'carta de término', certificado: 'certificado final' };
const dia = valor => valor.split('-').reverse().join('/');
const hora = valor => formato.format(valor) + ' (hora de Perú)';

function aviso(tipo, usuario, trabajo, evento, texto, actividad = null) {
  const clave = createHash('sha256').update(JSON.stringify([tipo, usuario, trabajo, actividad, evento])).digest('hex');
  return { clave, tipo, usuario, trabajo, actividad, texto: 'Trabajo #' + trabajo + ' · ' + texto };
}

function avisosTrabajo(t) {
  if (t.estado_plan_labor_social === 'pendiente') {
    return [aviso('solicitud', t.supervisor, t.id, t.docente_id,
      'Tienes una solicitud pendiente de aceptación. Revisa la designación en el portal.')];
  }
  if (t.estado_plan_labor_social !== 'aceptado') return [];
  if (t.conformidad_plan_social === 'pendiente' && t.archivo_plan_social) {
    return [aviso('revision_plan', t.supervisor, t.id, t.archivo_plan_social,
      'Se presentó un plan de trabajo. Está pendiente de tu revisión.')];
  }
  if (!t.conformidad_plan_social && !t.archivo_plan_social && !t.en_correccion) {
    return [aviso('carga_plan', t.usuario_id, t.id, 'inicial',
      'Tu solicitud fue aceptada. Presenta el plan de trabajo desde tu cuenta de estudiante.')];
  }
  return [];
}

function avisosActividad(item, usuario, ahora, config) {
  const plazo = plazoActual(item, ahora);
  const resultado = [];
  const agregar = (tipo, evento, texto) => resultado.push(aviso(tipo, usuario,
    item.trabajo_social_id, evento, 'Actividad #' + item.id + '. ' + texto, item.id));
  if (item.estado === 'observado') {
    const limite = plazo.limite;
    const nota = item.fecha_observacion || limite;
    if (limite && limite < ahora) return [];
    agregar('observacion', nota, 'El docente observó tu evidencia. Consulta las observaciones en el portal.' +
      (limite ? ' Plazo para corregir hasta el ' + hora(limite) + '.' : ''));
    if (limite && plazo.estado === 'a_tiempo' && limite - ahora <= config.horasCorreccion * 3600000) {
      agregar('correccion', limite, 'El plazo para corregir tu evidencia vence el ' + hora(limite) + '.');
    }
  } else if (!item.evidencia && item.estado !== 'aprobado') {
    const fin = obtenerFechaCalendario(item.fecha_fin_primero);
    const hoy = diaPeru(ahora);
    if (fin && fin >= hoy && Date.parse(fin) - Date.parse(hoy) <= config.diasActividad * 86400000) {
      agregar('actividad', fin, 'La actividad finaliza el ' + dia(fin) + '.' +
        (plazo.limite ? ' Presenta la evidencia hasta el ' + hora(plazo.limite) + '.' : ''));
    }
  }
  return resultado;
}

async function avisarIntegrantes(lista, trabajos) {
  const grupos = new Set(trabajos.filter(t => t.tipo_servicio_social === 'grupal').map(t => t.id));
  const porTrabajo = new Map();
  for (const a of lista) {
    if (!grupos.has(a.trabajo) || !['carga_plan', 'actividad', 'observacion', 'correccion'].includes(a.tipo)) continue;
    if (!porTrabajo.has(a.trabajo)) porTrabajo.set(a.trabajo, []);
    porTrabajo.get(a.trabajo).push(a);
  }
  if (!porTrabajo.size) return;
  const miembros = await db.query(`SELECT DISTINCT i.trabajo_social_id, e.id_usuario
    FROM integrantes_grupo i JOIN estudiantes e ON e.id_estudiante = i.estudiante_id
    WHERE i.trabajo_social_id IN (:ids) AND e.id_usuario IS NOT NULL`,
    { replacements: { ids: [...porTrabajo.keys()] }, type: QueryTypes.SELECT });
  for (const m of miembros) {
    for (const a of porTrabajo.get(m.trabajo_social_id) || []) {
      if (Number(a.usuario) === Number(m.id_usuario)) continue;
      const texto = a.texto.replace('Presenta el plan de trabajo desde tu cuenta de estudiante.',
        'El responsable del grupo debe presentar el plan de trabajo.')
        .replace('Presenta la evidencia hasta el', 'El responsable debe presentar la evidencia hasta el')
        .replace('Consulta las observaciones en el portal.', 'El responsable debe revisar las observaciones.')
        .replace('tu evidencia', 'la evidencia del grupo');
      lista.push({ ...a, usuario: m.id_usuario, texto: texto + ' Participas como integrante en modo de consulta.',
        clave: createHash('sha256').update(a.clave + ':' + m.id_usuario).digest('hex') });
    }
  }
}

async function candidatos(config, ahora = new Date()) {
  const trabajos = await db.query(`SELECT t.id, t.tipo_servicio_social, t.usuario_id, t.docente_id, d.id_usuario AS supervisor,
      t.estado_plan_labor_social, t.conformidad_plan_social, t.archivo_plan_social, t.solicitud_termino,
      EXISTS(SELECT 1 FROM observaciones_trabajo_social o
        WHERE o.trabajo_id=t.id AND o.tipo='conformidad') AS en_correccion
    FROM trabajo_social_seleccionado t
    LEFT JOIN docentes d ON d.id_docente=t.docente_id
    WHERE t.anulado_en IS NULL AND t.estado_plan_labor_social IN ('pendiente','aceptado')
      AND t.estado_informe_final <> 'aprobado'`, { type: QueryTypes.SELECT });
  const lista = trabajos.flatMap(avisosTrabajo);
  const activos = trabajos.filter(t => t.estado_plan_labor_social === 'aceptado' &&
    t.conformidad_plan_social === 'aceptado' && !['solicitada','aprobada'].includes(t.solicitud_termino));
  const responsables = new Map(activos.map(t => [t.id, t.usuario_id]));
  for (let i = 0; i < activos.length; i += 100) {
    const filas = await Actividad.findAll({ where: {
      trabajo_social_id: activos.slice(i, i + 100).map(t => t.id),
      [Op.or]: [{ estado: 'observado' }, { id: Foto.filtroActividad(false) }],
    } });
    for (const item of await plazosVigentes(filas)) {
      lista.push(...avisosActividad(item, responsables.get(item.trabajo_social_id), ahora, config));
    }
  }

  await avisarIntegrantes(lista, trabajos);
  const gestores = await db.query(`SELECT u.id_usuario FROM usuario u
    JOIN roles r ON u.rol_id=r.id_rol WHERE r.nombre_rol='gestor-udh'`, { type: QueryTypes.SELECT });
  if (gestores.length) {
    const docs = await pendientes({ seccion: 'documentos' }, true);
    for (const f of docs.filas) {
      for (const gestor of gestores) {
        lista.push(aviso('documentos', gestor.id_usuario, f.trabajo, [f.tipo, f.codigo],
          'Pendiente de generación en Control de documentos: ' + tiposPdf[f.tipo] + '.'));
      }
    }
  }
  return lista.filter(a => a.usuario);
}

module.exports = { candidatos, avisosActividad, avisosTrabajo };
