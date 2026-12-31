require('dotenv').config();

const express = require('express');
require('express-async-errors');
const { respuestasApi, errorGlobal } = require('./middlewares/errores');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');
const sequelize = require('./config/database');

const Roles = require('./models/Roles');
const Usuario = require('./models/Usuario');
const { iniciarCorreos } = require('./src/domains/correos');
const CertificadoFinalMiembro = require('./models/CertificadoFinalMiembro');
const ProgramasAcademicos = require('./models/ProgramasAcademicos');
const Estudiantes = require('./models/Estudiantes');
const CronogramaActividad = require('./models/CronogramaActividad');
const Docentes = require('./models/Docentes');
const ObservacionTrabajoSocial = require('./models/ObservacionTrabajoSocial');
const LaboresSociales = require('./models/LaboresSociales');
const TrabajoSocialSeleccionado = require('./models/TrabajoSocialSeleccionado');
const IntegranteGrupo = require('./models/IntegranteGrupo');
const Facultades = require('./models/Facultades');
const SystemConfig = require('./models/SystemConfig');
const Contactos = require('./models/Contactos');
const DocumentoOficial = require('./models/DocumentoOficial');

const trabajoSocialDomain = require('./src/domains/trabajo-social');
const authDomain = require('./src/domains/auth');
const usuariosDomain = require('./src/domains/usuarios');
const programasDomain = require('./src/domains/programas');
const facultadesDomain = require('./src/domains/facultades');
const lineasDomain = require('./src/domains/lineas');
const adminDomain = require('./src/domains/admin');
const laboresDomain = require('./src/domains/labores');
const docentesDomain = require('./src/domains/docentes');
const dashboardDomain = require('./src/domains/dashboard');
const contactosDomain = require('./src/domains/contactos');
const documentosOficialesDomain = require('./src/domains/documentos-oficiales');
const cronogramaDomain = require('./src/domains/cronograma');
const estudiantesDomain = require('./src/domains/estudiantes');
const integrantesDomain = require('./src/domains/integrantes');
const cartasAceptacionDomain = require('./src/domains/cartas-aceptacion');
const cartasTerminoDomain = require('./src/domains/cartas-termino');
const certificadosFinalesDomain = require('./src/domains/certificados-finales');
const planDomain = require('./src/domains/plan');
const informesFinalesDomain = require('./src/domains/informes-finales');

const app = express();

// Orígenes permitidos para producción y desarrollo local.
const allowedOrigins = [
  process.env.FRONTEND_URL,
  'http://localhost:3000',
].filter(Boolean);

const corsOptions = {
  origin: allowedOrigins,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
};

app.use(cors(corsOptions));

app.use(
  helmet({
    crossOriginOpenerPolicy: false,
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'frame-ancestors': ["'self'", ...allowedOrigins],
      },
    },
  })
);

app.use('/api', respuestasApi);
app.use(express.json());

// Las cartas históricas de solicitudes rechazadas no son documentos vigentes.
app.get('/uploads/cartas_aceptacion/:archivo', async (req, res, next) => {
  const coincidencia = /^carta_aceptacion_(\d+)(?:_.*)?\.pdf$/i.exec(req.params.archivo);
  if (!coincidencia) return next();
  try {
    const trabajo = await TrabajoSocialSeleccionado.findByPk(coincidencia[1], {
      attributes: ['estado_plan_labor_social']
    });
    if (!trabajo || trabajo.estado_plan_labor_social === 'rechazado') return res.sendStatus(404);
    return next();
  } catch (error) {
    return next(error);
  }
});

// Aplicar la misma validación a los enlaces directos y a los enlaces del QR.
const { enviarPdf } = require('./src/domains/documentos/validaciones');
const archivosMiembro = {
  cartas_aceptacion: require('./models/CartaAceptacion'),
  cartas_termino_integrantes: require('./models/CartaTermino'),
  certificados_finales_miembros: CertificadoFinalMiembro,
};
const carpetasPdf = ['cartas_aceptacion', 'cartas_termino', 'cartas_termino_integrantes',
  'certificados_finales', 'certificados_finales_miembros'];
for (const carpeta of carpetasPdf) {
  app.get('/uploads/' + carpeta + '/:archivo', async (req, res, next) => {
    const { archivo } = req.params;
    if (!/^[a-zA-Z0-9_-]+\.pdf$/i.test(archivo)) return res.sendStatus(404);
    try {
      const miembro = archivosMiembro[carpeta] && await archivosMiembro[carpeta].findOne({
        where: { nombre_archivo_pdf: archivo }, attributes: ['trabajo_id'],
      });
      const campo = { cartas_aceptacion: 'carta_aceptacion_pdf', cartas_termino: 'carta_termino_pdf',
        certificados_finales: 'certificado_final' }[carpeta];
      const where = miembro ? { id: miembro.trabajo_id } : campo && { [campo]: archivo };
      if (!where || !await TrabajoSocialSeleccionado.findOne({ where, attributes: ['id'] })) {
        return res.sendStatus(404);
      }
      res.set('Access-Control-Allow-Origin', '*');
      res.set('Cross-Origin-Resource-Policy', 'cross-origin');
      return await enviarPdf(res, path.join(__dirname, 'uploads', carpeta, archivo), archivo);
    } catch (error) {
      if (error.status) return res.status(error.status).json({ message: error.message });
      return next(error);
    }
  });
}

app.get('/uploads/informes_finales/:archivo', async (req, res, next) => {
  try {
    const vigente = await TrabajoSocialSeleccionado.findOne({
      where: { informe_final_pdf: req.params.archivo }, attributes: ['id'],
    });
    if (!vigente) return res.sendStatus(404);
    return next();
  } catch (error) {
    return next(error);
  }
});

app.use(
  '/uploads',
  require('./src/domains/plan/archivoPlan'),
  express.static(path.join(__dirname, 'uploads'), {
    setHeaders: (res) => {
      res.set('Access-Control-Allow-Origin', '*');
      res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    },
  })
);

app.get('/api/ping', (req, res) => {
  res.json({
    ok: true,
    mensaje: 'backend funcionando',
  });
});

app.use('/api/auth', authDomain);
app.use('/api/comunicados', require('./src/domains/correos/comunicados'));
app.use('/api/onboarding', require('./src/domains/onboarding/routes'));
app.use('/api/avisos', require('./src/domains/correos/internas'));
app.use('/api/registros-excepcionales', require('./src/domains/registros-excepcionales/routes'));
app.use('/api/facultades', facultadesDomain);
app.use('/api/lineas', lineasDomain);
app.use('/api/programas', programasDomain);
app.use('/api/dashboard', dashboardDomain);
app.use('/api/reportes', require('./src/domains/reportes/routes'));
app.use('/api/docentes', docentesDomain);
app.use('/api/usuarios', usuariosDomain);
app.use('/api/certificados-final', certificadosFinalesDomain);
app.use('/api/procedimientos-ssu/historial', require('./src/domains/procedimientos/routes'));
app.use('/api/control-documentos', require('./src/domains/documentos/routes'));
app.use('/api/admin', adminDomain);
app.use('/api/cartas-aceptacion', cartasAceptacionDomain);
app.use('/api/cartas-termino', cartasTerminoDomain);
app.use('/api/cronograma', cronogramaDomain);
app.use('/api/integrantes', integrantesDomain);
app.use('/api/labores', laboresDomain);
app.use('/api/estudiantes', estudiantesDomain);
app.use('/api/plan', planDomain);
app.use('/api/informes-finales', informesFinalesDomain);
app.use('/api/trabajo-social', trabajoSocialDomain);
app.use('/api/contactos', contactosDomain);
app.use('/api/documentos-oficiales', documentosOficialesDomain);

app.use('/api', (req, res) => res.status(404).json({ message: 'No se encontró la ruta solicitada.' }));
app.use(errorGlobal);

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('Conexión a la base de datos exitosa');

    await Roles.sync();
    await require('./models/PeriodoAcademico').sync();
    await TrabajoSocialSeleccionado.sync();
    await Usuario.sync();
    await DocumentoOficial.sync();
    await SystemConfig.sync();
    await ProgramasAcademicos.sync();
    await Docentes.sync();
    await ObservacionTrabajoSocial.sync();
    await LaboresSociales.sync();
    await Facultades.sync();
    await CronogramaActividad.sync();
    await Estudiantes.sync();
    for (const modelo of Object.values(archivosMiembro)) await modelo.sync();
    await IntegranteGrupo.sync();
    await Contactos.sync();

    console.log('Base de datos sincronizada correctamente');

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Servidor escuchando en el puerto ${PORT}`);
      require('./src/domains/correos/sincronizar').iniciarAvisos();
      require('./src/domains/documentos/recuperacion').iniciarRecuperacion();
      iniciarCorreos();
    });
  } catch (error) {
    console.error('Error al iniciar el servidor:', error);
    process.exit(1);
  }
};

startServer();
