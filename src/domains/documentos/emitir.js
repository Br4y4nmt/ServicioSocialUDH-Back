const { incluirEstudiante, datosConIdEstudiante } = require('../integrantes/services/datosIntegrantes');
const recuperacion = require('./recuperacion');
const Procedimiento = require('../../../models/ProcedimientoSSU');
const fs = require('fs/promises');
const path = require('path');
const { isDeepStrictEqual } = require('util');
const { abrirNavegador } = require('./navegador');
const { leerFirmaDocente, leerPdf } = require('./validaciones');
const sequelize = require('../../../config/database');
const Trabajo = require('../../../models/TrabajoSocialSeleccionado');
const Estudiantes = require('../../../models/Estudiantes');
const Docentes = require('../../../models/Docentes');
const Programas = require('../../../models/ProgramasAcademicos');
const Facultades = require('../../../models/Facultades');
const Labores = require('../../../models/LaboresSociales');
const IntegranteGrupo = require('../../../models/IntegranteGrupo');

const texto = valor => String(valor ?? '').trim();
const carpeta = nombre => path.join(__dirname, '../../../uploads', nombre);

function fallar(status, message) {
  throw Object.assign(new Error(message), { status, statusCode: status });
}

async function cargarDatos(config, { trabajoId, usuarioId, administrativo }, transaction) {
  const opciones = transaction ? { transaction, lock: transaction.LOCK.UPDATE } : {};
  const trabajo = await Trabajo.findByPk(trabajoId, opciones);
  if (!trabajo) fallar(404, 'Trabajo social no encontrado.');

  const { campo, modelo, esCarta, validar } = config;
  if (administrativo && !habilitado(config, trabajo)) {
    fallar(409, 'El documento aún no cuenta con la aprobación correspondiente.');
  }
  let docente;
  if (esCarta) {
    if (!usuarioId) fallar(401, 'Usuario no autenticado.');
    docente = await Docentes.findOne({
      where: { id_docente: trabajo.docente_id, ...(administrativo ? {} : { id_usuario: usuarioId }) }, ...opciones,
    });
    if (!docente && administrativo) fallar(409, 'El trabajo no tiene un docente asignado válido.');
    if (!docente) fallar(403, 'Solo el supervisor asignado puede emitir la carta.');
    if (!texto(docente.firma_digital) || !texto(docente.nombre_docente)) {
      fallar(400, 'Completa el nombre y la firma digital del docente antes de emitir la carta.');
    }
  }
  validar(trabajo, fallar);
  const tipo = texto(trabajo.tipo_servicio_social).toLowerCase();
  if (!['individual', 'grupal'].includes(tipo)) fallar(409, 'Modalidad de servicio social inválida.');
  const filasGrupo = await IntegranteGrupo.findAll({
    include: [incluirEstudiante({ detalle: true })],
    where: { trabajo_social_id: trabajo.id }, order: [['id_integrante', 'ASC']], ...opciones,
  });
  const integrantes = filasGrupo.map(datosConIdEstudiante);
  if (tipo === 'grupal' && !integrantes.length) fallar(409, 'El trabajo grupal no tiene integrantes registrados.');
  if (tipo === 'individual' && integrantes.length) fallar(409, 'El trabajo individual aún tiene integrantes vinculados.');

  const estudiante = await Estudiantes.findOne({
    ...opciones, where: { id_usuario: trabajo.usuario_id }, attributes: ['nombre_estudiante', 'codigo']
  });
  const programa = await Programas.findByPk(trabajo.programa_academico_id, opciones);
  const facultad = esCarta && await Facultades.findByPk(trabajo.facultad_id, opciones);
  const labor = config.requiereLabor && await Labores.findByPk(trabajo.labor_social_id, opciones);
  if (config.requiereLabor && !texto(labor?.nombre_labores)) fallar(409, 'Falta la labor social.');

  const personas = [{
    codigo: texto(estudiante?.codigo),
    nombreEstudiante: texto(estudiante?.nombre_estudiante),
    nombrePrograma: texto(programa?.nombre_programa),
    nombreFacultad: texto(facultad?.nombre_facultad),
  }, ...integrantes.map(i => ({
    estudiante_id: i.estudiante_id,
    codigo: texto(i.codigo),
    nombreEstudiante: texto(i.nombre_completo),
    nombrePrograma: texto(i.programa_academico),
    nombreFacultad: texto(i.facultad),
  }))];
  const codigos = new Set();
  personas.forEach(({ codigo, nombreEstudiante, nombrePrograma, nombreFacultad }, indice) => {
    const rol = indice ? 'integrante ' + indice : 'responsable';
    const faltantes = [];
    if (!/^\d{1,20}$/.test(codigo)) faltantes.push('código universitario válido');
    if (!nombreEstudiante) faltantes.push('nombre');
    if (!nombrePrograma) faltantes.push('programa académico');
    if (esCarta && !nombreFacultad) faltantes.push('facultad');
    if (faltantes.length) fallar(409, 'Falta completar del ' + rol + ': ' + faltantes.join(', ') + '.');
    if (codigos.has(codigo)) fallar(409, 'El código del ' + rol + ' se repite en el grupo.');
    codigos.add(codigo);
  });

  const anteriores = await modelo.findAll({
    where: { trabajo_id: trabajo.id }, attributes: ['estudiante_id', 'nombre_archivo_pdf'],
    order: [['estudiante_id', 'ASC']], raw: true, ...opciones,
  });
  const datos = {
    personas, anteriores, principal: trabajo[campo], tipo, estado: trabajo[config.estado],
    responsable: trabajo.usuario_id, supervisor: trabajo.docente_id,
    comunes: {
      nombreDocente: docente?.nombre_docente, firmaDigital: docente?.firma_digital,
      nombreLabor: labor?.nombre_labores,
    },
  };
  return { trabajo, datos };
}

async function borrar(rutas) {
  for (const ruta of rutas) {
    try {
      await fs.unlink(ruta);
    } catch (error) {
      if (error.code !== 'ENOENT') console.error('No se pudo retirar el PDF:', ruta, error);
    }
  }
}

// El trabajo pertenece al servidor. Desconectar la respuesta HTTP no cancela la promesa.
const enCurso = new Map();

async function emitir(config, solicitud, pendiente) {
  const { trabajoId, usuarioId, baseUrl } = solicitud;
  if (!/^\d+$/.test(String(trabajoId)) || Number(trabajoId) < 1) fallar(400, 'ID de trabajo social inválido.');
  if (!texto(baseUrl)) fallar(500, 'Falta configurar la URL de verificación.');
  if (!usuarioId) fallar(401, 'Usuario no autenticado.');
  if (solicitud.administrativo) {
    const { codigos, motivo, autorizacion } = solicitud;
    if (!usuarioId) fallar(403, 'Gestor no identificado.');
    if (!Array.isArray(codigos) || !codigos.length || codigos.some(c => typeof c !== 'string' || !/^\d{1,20}$/.test(c)) ||
        new Set(codigos).size !== codigos.length) fallar(400, 'Selecciona estudiantes válidos.');
    if (typeof motivo !== 'string' || !motivo.trim() || motivo.trim().length > 1000 ||
        typeof autorizacion !== 'string' || !autorizacion.trim() || autorizacion.trim().length > 255) {
      fallar(400, 'Completa el motivo y la referencia de autorización.');
    }
  }
  if (pendiente) return recuperacion.ejecutarConReserva(config, solicitud, ejecutar, pendiente);
  // Nunca compartir el resultado autorizado de un supervisor con otro usuario.
  const clave = JSON.stringify([!!solicitud.administrativo, config.campo, String(trabajoId).replace(/^0+/, ''), usuarioId, solicitud.codigos]);
  if (!enCurso.has(clave)) {
    const proceso = recuperacion.ejecutarConReserva(config, solicitud, ejecutar).finally(() => enCurso.delete(clave));
    enCurso.set(clave, proceso);
  }
  return enCurso.get(clave);
}

async function ejecutar(config, solicitud, contexto) {
  let inicial;
  for (let intento = 1; ; intento++) {
    try {
      const actual = await cargarDatos(config, solicitud);
      const { trabajo, datos } = actual;
      const estados = habilitado(config, trabajo)
        ? await revisar(config, trabajo, datos.personas, datos.anteriores) : [];
      const seleccion = solicitud.administrativo ? new Set(solicitud.codigos) : null;
      if (seleccion && datos.personas.filter(p => seleccion.has(p.codigo)).length !== seleccion.size) {
        fallar(409, 'La selección no corresponde al trabajo vigente. Actualiza el listado.');
      }
      const incluido = i => !seleccion || seleccion.has(datos.personas[i].codigo);
      if (estados.some((doc, i) => incluido(i) && doc.bloqueado)) fallar(409, 'Revisa los permisos de lectura antes de regenerar los PDF.');
      const pendientes = datos.personas.map((_, i) => incluido(i) && estados[i]?.estado !== 'generado');
      if (!pendientes.some(Boolean)) {
        return resultado(config, trabajo, datos.principal, datos.personas.length - 1, true);
      }
      // Las cartas se aprueban y publican en la misma transacción. Para certificados,
      // el informe se aprueba antes de emitir el primer lote.
      const publicado = (config.esCarta && habilitado(config, trabajo)) ||
        datos.principal != null || datos.anteriores.length > 0;
      if (!solicitud.administrativo && publicado) {
        fallar(409, 'La emisión original ya se realizó. Solicita a la Oficina de SSU la regularización de los PDF faltantes o dañados en Control de documentos.');
      }
      if (inicial && !isDeepStrictEqual(inicial, datos)) {
        fallar(409, 'El trabajo cambió durante el reintento. Revisa la solicitud antes de continuar.');
      }
      inicial = datos;
      if (!contexto.tarea) {
        contexto.tarea = await recuperacion.registrar(config, solicitud, actual);
        contexto.timer = recuperacion.mantenerReserva(contexto.tarea);
      }
      recuperacion.verificar(contexto.tarea, actual);
      return await generarLote(config, solicitud, actual, pendientes, estados, contexto.tarea);
    } catch (error) {
      const codigo = error.original?.code || error.code;
      const temporal = ['ECONNRESET', 'ETIMEDOUT', 'ECONNREFUSED', 'PROTOCOL_CONNECTION_LOST',
        'ER_LOCK_DEADLOCK', 'ER_LOCK_WAIT_TIMEOUT', 'EPIPE'].includes(codigo);
      if (!temporal || intento >= 3) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * intento));
    }
  }
}

function habilitado(config, trabajo) {
  return trabajo[config.estado] === (config.esCarta ? config.cambios[config.estado] : 'aprobado');
}

async function diagnostico(directorio, nombre) {
  if (!nombre) return { estado: 'pendiente', detalle: 'Sin PDF registrado' };
  if (path.basename(nombre) !== nombre || !nombre.endsWith('.pdf')) {
    return { estado: 'error', detalle: 'Referencia inválida' };
  }
  try {
    await leerPdf(path.join(carpeta(directorio), nombre));
    return { estado: 'generado', detalle: 'PDF verificado' };
  } catch (error) {
    if (error.status === 404) return { estado: 'error', detalle: 'Archivo ausente' };
    if (error.status === 503) return { estado: 'error', detalle: 'Sin acceso al archivo', bloqueado: true };
    if (error.status === 422) return { estado: 'error', detalle: 'PDF dañado o vacío' };
    throw error;
  }
}

async function revisar(config, trabajo, personas, anteriores) {
  const usados = new Set();
  const estados = [];
  for (const [indice, persona] of personas.entries()) {
    const registros = indice ? anteriores.filter(f => f.estudiante_id === persona.estudiante_id) : [];
    const nombre = indice ? registros[0]?.nombre_archivo_pdf : trabajo[config.campo];
    const directorio = indice ? config.miembros : config.directorio;
    const clave = directorio + '/' + nombre;
    if (registros.length > 1 || (nombre && usados.has(clave))) {
      estados.push({ estado: 'error', detalle: 'Referencia duplicada' });
    } else {
      estados.push(await diagnostico(directorio, nombre));
    }
    if (nombre) usados.add(clave);
  }
  return estados;
}

function resultado(config, trabajo, nombre, cantidad, reutilizado) {
  return {
    message: reutilizado ? 'Los documentos ya se generaron correctamente.' : config.mensaje,
    trabajo_id: trabajo.id, tipo_servicio_social: trabajo.tipo_servicio_social,
    ...config.cambios, [config.campo]: nombre, reutilizado,
    [config.esCarta ? 'cartas_integrantes' : 'certificados_integrantes']: cantidad,
  };
}

async function generarLote(config, solicitud, { trabajo, datos }, pendientes, estados, tarea) {
  const { baseUrl } = solicitud;
  const { modelo, campo, cambios, prefijo, directorio, miembros } = config;
  const firmaDataUri = config.esCarta ? await leerFirmaDocente(datos.comunes.firmaDigital) : undefined;
  const lote = tarea.reserva;
  const fecha = new Date();
  const nuevos = [];
  let pendienteConfirmacion = false;
  const filas = [];
  const principal = !pendientes[0] ? datos.principal : `${prefijo}_${trabajo.id}_${lote}.pdf`;
  const url = baseUrl.replace(/\/$/, '') + config.ruta + trabajo.id;
  const valores = {
    ...(solicitud.administrativo ? {} : cambios),
    ...(!solicitud.administrativo && campo === 'carta_aceptacion_pdf' ? { ultimo_avance: fecha } : {}),
    ...(pendientes[0] ? { [campo]: principal } : {}),
  };
  try {
    await fs.mkdir(carpeta(directorio), { recursive: true });
    if (miembros !== directorio && datos.personas.length > 1) {
      await fs.mkdir(carpeta(miembros), { recursive: true });
    }
    const browser = await abrirNavegador({
      headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    try {
      for (const [indice, persona] of datos.personas.entries()) {
        if (!pendientes[indice]) continue;
        const { codigo } = persona;
        const nombre = indice ? `${prefijo}_${trabajo.id}_${codigo}_${lote}.pdf` : principal;
        const ruta = path.join(carpeta(indice ? miembros : directorio), nombre);
        const urlVerificacion = indice ? url + config.separador + codigo : url;
        const pdf = await config.render({ ...datos.comunes, ...persona, fecha, urlVerificacion, browser, firmaDataUri });
        const archivo = await fs.open(ruta, 'wx');
        nuevos.push(ruta);
        try {
          await archivo.writeFile(pdf);
          await archivo.sync();
        } finally {
          await archivo.close();
        }
        const contenido = await leerPdf(ruta);
        if (!contenido.equals(pdf)) {
          fallar(500, 'No se pudo verificar el PDF generado.');
        }
        if (indice) filas.push({
          trabajo_id: trabajo.id, estudiante_id: persona.estudiante_id, nombre_archivo_pdf: nombre,
        });
      }
    } finally {
      await browser.close();
    }

    // Renderizar fuera de la transacción y comprobar de nuevo antes de publicar el lote.
    await sequelize.transaction(async transaction => {
      const vigente = await cargarDatos(config, solicitud, transaction);
      recuperacion.verificar(tarea, vigente);
      await recuperacion.verificarRol(config, solicitud, transaction);
      await recuperacion.completar(tarea, transaction);
      if (!isDeepStrictEqual(datos, vigente.datos)) {
        fallar(409, 'El trabajo cambió durante la generación. Actualiza la vista e inténtalo nuevamente.');
      }
      if (solicitud.administrativo) {
        const actual = await revisar(config, vigente.trabajo, datos.personas, datos.anteriores);
        const registros = [];
        for (const [i, persona] of datos.personas.entries()) {
          if (!pendientes[i]) continue;
          if (actual[i].estado === 'generado' || actual[i].bloqueado) {
            fallar(409, 'Cambió el estado del documento. Actualiza el listado.');
          }
          registros.push({
            tipo: 'regularizacion_documento', trabajo_social_id: trabajo.id, gestor_id: solicitud.usuarioId,
            motivo: solicitud.motivo.trim(), autorizacion: solicitud.autorizacion.trim(),
            detalle: {
              documento: solicitud.tipo, codigo: persona.codigo, nombre: persona.nombreEstudiante,
              rol: i ? 'Integrante' : 'Responsable', incidencia: estados[i].detalle,
              archivo: i ? filas.find(f => f.estudiante_id === persona.estudiante_id).nombre_archivo_pdf : principal,
            },
          });
        }
        await Procedimiento.bulkCreate(registros, { transaction, validate: true });
      }
      if (filas.length) {
        await modelo.destroy({
          where: { trabajo_id: trabajo.id, estudiante_id: filas.map(f => f.estudiante_id) },
          transaction,
        });
      }
      if (filas.length) await modelo.bulkCreate(filas, { transaction, validate: true });
      if (Object.keys(valores).length) await vigente.trabajo.update(valores, { transaction });
      pendienteConfirmacion = true;
    });
  } catch (error) {
    // Si se perdió la conexión durante COMMIT, no borrar archivos que MySQL pudo publicar.
    if (pendienteConfirmacion) {
      const actual = await Trabajo.findByPk(trabajo.id, { useMaster: true });
      if (actual?.[campo] === principal && (!filas.length || await modelo.count({
        where: { trabajo_id: trabajo.id, nombre_archivo_pdf: filas.map(f => f.nombre_archivo_pdf) }, useMaster: true,
      }) === filas.length)) return resultado(config, trabajo, principal, datos.personas.length - 1, false);
    }
    await borrar(nuevos);
    throw error;
  }

  const reemplazados = new Set(filas.map(f => f.estudiante_id));
  const conservar = new Set([principal, ...datos.anteriores
    .filter(f => !reemplazados.has(f.estudiante_id)).map(f => f.nombre_archivo_pdf)]);
  // Una reserva anterior de esta misma tarea no pudo publicar: al confirmar se elimina la tarea.
  // Limitar la limpieza a sus UUID y a los estudiantes que siguen en el expediente verificado.
  for (const anterior of tarea.lotes || []) {
    if (anterior === lote || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(anterior)) continue;
    await borrar(datos.personas.flatMap(({ codigo }, i) => {
      const nombre = prefijo + '_' + trabajo.id + '_' + (i ? codigo + '_' : '') + anterior + '.pdf';
      return conservar.has(nombre) ? [] : [path.join(carpeta(i ? miembros : directorio), nombre)];
    }));
  }
  const previos = [datos.principal, ...datos.anteriores.map(f => f.nombre_archivo_pdf)];
  await borrar(previos.flatMap((nombre, i) =>
    nombre && !conservar.has(nombre) && nombre === path.basename(nombre) &&
    nombre.startsWith(prefijo + '_' + trabajo.id + '_') && nombre.endsWith('.pdf')
      ? [path.join(carpeta(i ? miembros : directorio), nombre)] : []));
  return { ...resultado(config, trabajo, principal, datos.personas.length - 1, false),
    reparados: pendientes.filter(Boolean).length };

}

module.exports = { emitir, revisar, habilitado };
