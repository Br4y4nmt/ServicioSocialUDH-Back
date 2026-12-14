require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');
const sequelize = require('./config/database');

const Roles = require('./models/Roles');
const Usuario = require('./models/Usuario');
const Notificacion = require('./models/Notificacion');
const CartaAceptacion = require('./models/CartaAceptacion');
const CartaTermino = require('./models/CartaTermino');
const LineaDeAccion = require('./models/LineaDeAccion');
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

const corsOptions = {
  //origin: 'http://localhost:3000',
  origin: 'https://serviciosocial.udh.edu.pe',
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
        'frame-ancestors': ["'self'", 'https://serviciosocial.udh.edu.pe'],
        //'frame-ancestors': ["'self'", 'http://localhost:3000'],
      },
    },
  })
);

app.use(express.json());

app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'), {
    setHeaders: (res) => {
      res.set('Access-Control-Allow-Origin', '*');
      res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    },
  })
);

app.use('/api/auth', authDomain);
app.use('/api/facultades', facultadesDomain);
app.use('/api/lineas', lineasDomain);
app.use('/api/programas', programasDomain);
app.use('/api/dashboard', dashboardDomain);
app.use('/api/docentes', docentesDomain);
app.use('/api/usuarios', usuariosDomain);
app.use('/api/certificados-final', certificadosFinalesDomain);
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

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('Conexión a la base de datos exitosa');

    await Roles.sync();
    await TrabajoSocialSeleccionado.sync();
    await Usuario.sync();
    await DocumentoOficial.sync();
    await SystemConfig.sync();
    await Notificacion.sync();
    await ProgramasAcademicos.sync();
    await Docentes.sync();
    await ObservacionTrabajoSocial.sync();
    await LaboresSociales.sync();
    await Facultades.sync();
    await CertificadoFinalMiembro.sync();
    await CronogramaActividad.sync();
    await IntegranteGrupo.sync();
    await Estudiantes.sync();
    await Contactos.sync();

    console.log('Base de datos sincronizada correctamente');

    const PORT = process.env.PORT || 5000;
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Servidor escuchando en el puerto ${PORT}`);
    });
  } catch (error) {
    console.error('Error al iniciar el servidor:', error);
  }
};

startServer();