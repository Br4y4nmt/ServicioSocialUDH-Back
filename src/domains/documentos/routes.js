const { incluirEstudiante, datosConIdEstudiante } = require('../integrantes/services/datosIntegrantes');
const router = require('express').Router();
const { Op } = require('sequelize');
const auth = require('../../../middlewares/authMiddleware');
const verificarRol = require('../../../middlewares/verificarRol');
const Trabajo = require('../../../models/TrabajoSocialSeleccionado');
const Estudiante = require('../../../models/Estudiantes');
const Integrante = require('../../../models/IntegranteGrupo');
const { emitir, revisar, habilitado } = require('./emitir');
const tipos = new Map([
  ['aceptacion', require('../cartas-aceptacion/services/aceptarDesignacion.service').config],
  ['termino', require('../cartas-termino/services/aprobarCartaTermino.service').config],
  ['certificado', require('../certificados-finales/services/generarCertificadoFinal.service').config],
]);

router.use(auth, verificarRol('gestor-udh'));

function responderError(res, error) {
  if (error.status && error.status < 500) return res.status(error.status).json({ message: error.message });
  console.error('Control de documentos:', error);
  return res.status(500).json({ message: 'No se pudo completar la operación. Revisa los archivos, las firmas y la configuración del servidor.' });
}

async function buscar(texto) {
  if (!texto) return {};
  const patron = { [Op.like]: '%' + texto + '%' };
  const [responsables, integrantes] = await Promise.all([
    Estudiante.findAll({
      where: { [Op.or]: [{ codigo: patron }, { nombre_estudiante: patron }] },
      attributes: ['id_usuario'], raw: true,
    }),
    Integrante.findAll({
      include: [{ association: 'estudiante', attributes: [], required: true }],
      where: { [Op.or]: [
        { '$estudiante.codigo$': patron }, { '$estudiante.nombre_estudiante$': patron }
      ] },
      attributes: ['trabajo_social_id'], raw: true,
    }),
  ]);
  const ids = integrantes.map(i => i.trabajo_social_id);
  if (/^\d+$/.test(texto)) ids.push(texto);
  return { [Op.or]: [{ id: ids }, { usuario_id: responsables.map(e => e.id_usuario) }] };
}

router.get('/', async (req, res) => {
  try {
    const pagina = Math.max(1, Math.min(1000000, parseInt(req.query.pagina, 10) || 1));
    const limite = 10;
    const where = await buscar(String(req.query.buscar || '').trim().slice(0, 100));
    where[Op.and] = [{ [Op.or]: [...tipos.values()].map(c => ({
      [c.estado]: c.esCarta ? c.cambios[c.estado] : 'aprobado',
    })) }];
    const { count, rows } = await Trabajo.findAndCountAll({
      where, order: [['id', 'DESC']], offset: (pagina - 1) * limite, limit: limite, raw: true,
      attributes: ['id', 'usuario_id', 'tipo_servicio_social', ...[...tipos.values()].flatMap(c => [c.campo, c.estado])],
    });
    const ids = rows.map(t => t.id);
    const responsables = await Estudiante.findAll({
      where: { id_usuario: rows.map(t => t.usuario_id) },
      attributes: ['id_usuario', 'nombre_estudiante', 'codigo'], raw: true,
    });
    const filasGrupo = await Integrante.findAll({
      where: { trabajo_social_id: ids }, order: [['id_integrante', 'ASC']],
      attributes: ['trabajo_social_id', 'estudiante_id'], include: [incluirEstudiante()],
    });
    const miembros = filasGrupo.map(datosConIdEstudiante);
    const archivos = {};
    for (const [tipo, config] of tipos) {
      archivos[tipo] = await config.modelo.findAll({
        where: { trabajo_id: ids }, attributes: ['trabajo_id', 'estudiante_id', 'nombre_archivo_pdf'], raw: true,
      });
    }
    const trabajos = [];
    for (const t of rows) {
      const responsable = responsables.find(e => e.id_usuario === t.usuario_id);
      const personas = [{
        codigo: String(responsable?.codigo ?? '').trim(), nombre: responsable?.nombre_estudiante || 'Responsable sin datos',
      }, ...miembros.filter(i => i.trabajo_social_id === t.id).map(i => ({
        estudiante_id: i.estudiante_id, codigo: String(i.codigo ?? '').trim(), nombre: i.nombre_completo,
      }))];
      const documentos = {};
      for (const [tipo, config] of tipos) {
        if (!habilitado(config, t)) continue;
        const registros = archivos[tipo].filter(f => f.trabajo_id === t.id);
        const estados = await revisar(config, t, personas, registros);
        documentos[tipo] = estados.map((doc, i) => {
          if (doc.estado !== 'generado') return doc;
          const sufijo = i ? config.separador + encodeURIComponent(personas[i].codigo) : '';
          return { ...doc, descarga: config.ruta + t.id + sufijo };
        });
      }
      trabajos.push({ id: t.id, modalidad: t.tipo_servicio_social, personas, documentos });
    }
    res.set('Cache-Control', 'no-store').json({ trabajos, total: count, paginas: Math.ceil(count / limite) });
  } catch (error) {
    responderError(res, error);
  }
});

router.get('/historial', async (req, res) => {
  try {
    const pagina = Math.min(100000, Math.max(1, parseInt(req.query.pagina, 10) || 1));
    const { rows, count } = await require('../../../models/ProcedimientoSSU').findAndCountAll({
      where: { tipo: 'regularizacion_documento' }, order: [['id', 'DESC']], limit: 10, offset: (pagina - 1) * 10,
    });
    const gestores = await require('../../../models/Usuario').findAll({
      where: { id_usuario: rows.map(f => f.gestor_id) }, attributes: ['id_usuario', 'email'],
    });
    const correos = new Map(gestores.map(g => [g.id_usuario, g.email]));
    res.set('Cache-Control', 'no-store').json({
      paginas: Math.ceil(count / 10),
      registros: rows.map(f => ({
        id: f.id, trabajo: f.trabajo_social_id, fecha: f.fecha, gestor: correos.get(f.gestor_id) || '#' + f.gestor_id,
        motivo: f.motivo, autorizacion: f.autorizacion,
        detalle: typeof f.detalle === 'string' ? JSON.parse(f.detalle) : f.detalle,
      })),
    });
  } catch (error) {
    responderError(res, error);
  }
});

router.post('/:id/:tipo/regenerar', async (req, res) => {
  const config = tipos.get(req.params.tipo);
  if (!config) return res.status(400).json({ message: 'Tipo de documento inválido.' });
  try {
    const resultado = await emitir(config, {
      trabajoId: req.params.id, administrativo: true, tipo: req.params.tipo,
      codigos: req.body?.codigos, motivo: req.body?.motivo, autorizacion: req.body?.autorizacion,
      usuarioId: req.user.id || req.user.id_usuario, baseUrl: process.env.BASE_URL?.replace(/\/+$/, ''),
    });
    res.json({ message: resultado.reutilizado ? 'Los documentos seleccionados ya estaban disponibles.' :
      'Se completó la generación de los documentos faltantes o dañados.' });
  } catch (error) {
    responderError(res, error);
  }
});

module.exports = router;
