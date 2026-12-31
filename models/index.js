const PeriodoAcademico = require('./PeriodoAcademico');
const LaborPrograma = require('./LaborPrograma');
const ProgramasAcademicos = require('./ProgramasAcademicos');
const Docentes = require('./Docentes');
const LaboresSociales = require('./LaboresSociales');
const Usuario = require('./Usuario');
const UsuarioOnboarding = require('./UsuarioOnboarding');
const Roles = require('./Roles');
const CertificadoFinalMiembro = require('./CertificadoFinalMiembro');
const TrabajoSocialSeleccionado = require('./TrabajoSocialSeleccionado');
const LineaDeAccion = require('./LineaDeAccion'); 
const CartaTermino = require('./CartaTermino'); 
const Facultades = require('./Facultades');
const CartaAceptacion = require('./CartaAceptacion'); 
const Estudiantes = require('./Estudiantes');
const BorradorPlan = require('./BorradorPlan');
const CronogramaActividad = require('./CronogramaActividad');
const EvidenciaActividad = require('./EvidenciaActividad');
const AutorizacionDosMeses = require('./AutorizacionDosMeses');
const AutorizacionDosMesesDetalle = require('./AutorizacionDosMesesDetalle');
const HabilitacionEvidencia = require('./HabilitacionEvidencia');
const IntegranteGrupo = require('./IntegranteGrupo'); 
const ObservacionTrabajoSocial = require('./ObservacionTrabajoSocial');
const DocumentoOficial = require('./DocumentoOficial');

LaboresSociales.hasMany(LaborPrograma, { as: 'vinculosPrograma', foreignKey: 'labor_social_id', onDelete: 'CASCADE' });
LaboresSociales.belongsToMany(ProgramasAcademicos, {
  as: 'programasRelacionados', through: LaborPrograma,
  foreignKey: 'labor_social_id', otherKey: 'programa_academico_id', onDelete: 'CASCADE'
});
ProgramasAcademicos.belongsToMany(LaboresSociales, {
  as: 'laboresRelacionadas', through: LaborPrograma,
  foreignKey: 'programa_academico_id', otherKey: 'labor_social_id', onDelete: 'RESTRICT'
});

Roles.hasMany(Usuario, { foreignKey: 'rol_id' });
Usuario.belongsTo(Roles, { foreignKey: 'rol_id' });

LineaDeAccion.hasMany(LaboresSociales, { foreignKey: 'linea_accion_id' });
LaboresSociales.belongsTo(LineaDeAccion, {
  foreignKey: 'linea_accion_id',
  as: 'LineaAccion' 
});

TrabajoSocialSeleccionado.belongsTo(PeriodoAcademico, {
  as: 'periodoAcademico', foreignKey: 'periodo_academico_id', onDelete: 'RESTRICT', onUpdate: 'RESTRICT',
});
Usuario.hasMany(TrabajoSocialSeleccionado, { foreignKey: 'usuario_id' });
TrabajoSocialSeleccionado.belongsTo(Usuario, { foreignKey: 'usuario_id' });

for (const documento of [CartaAceptacion, CartaTermino, CertificadoFinalMiembro]) {
  documento.belongsTo(Estudiantes, {
    as: 'estudiante', foreignKey: 'estudiante_id', onDelete: 'RESTRICT', onUpdate: 'CASCADE'
  });
}

TrabajoSocialSeleccionado.hasMany(CartaAceptacion, {
  foreignKey: 'trabajo_id',
  as: 'cartas'
});

CartaAceptacion.belongsTo(TrabajoSocialSeleccionado, {
  foreignKey: 'trabajo_id',
  as: 'trabajo'
});

ProgramasAcademicos.hasMany(TrabajoSocialSeleccionado, { foreignKey: 'programa_academico_id' });
TrabajoSocialSeleccionado.belongsTo(ProgramasAcademicos, { foreignKey: 'programa_academico_id' });

Docentes.hasMany(TrabajoSocialSeleccionado, { foreignKey: 'docente_id' });
TrabajoSocialSeleccionado.belongsTo(Docentes, { foreignKey: 'docente_id' });

LaboresSociales.hasMany(TrabajoSocialSeleccionado, { foreignKey: 'labor_social_id' });
TrabajoSocialSeleccionado.belongsTo(LaboresSociales, { foreignKey: 'labor_social_id' });

ProgramasAcademicos.hasMany(Docentes, { foreignKey: 'programa_academico_id' });
Docentes.belongsTo(ProgramasAcademicos, { foreignKey: 'programa_academico_id' });

TrabajoSocialSeleccionado.hasMany(CertificadoFinalMiembro, {
  foreignKey: 'trabajo_id',
  as: 'certificadosFinales'
});

CertificadoFinalMiembro.belongsTo(TrabajoSocialSeleccionado, {
  foreignKey: 'trabajo_id',
  as: 'trabajo'
});

TrabajoSocialSeleccionado.belongsTo(LineaDeAccion, {
  foreignKey: 'linea_accion_id',
  as: 'lineaAccion'
});

LineaDeAccion.hasMany(TrabajoSocialSeleccionado, {
  foreignKey: 'linea_accion_id',
  as: 'trabajosSociales'
});

TrabajoSocialSeleccionado.hasOne(BorradorPlan, {
  foreignKey: 'trabajo_social_id', as: 'borradorPlan', onDelete: 'CASCADE',
});
BorradorPlan.belongsTo(TrabajoSocialSeleccionado, {
  foreignKey: 'trabajo_social_id', as: 'trabajoSocial', onDelete: 'CASCADE',
});

TrabajoSocialSeleccionado.hasMany(CronogramaActividad, { foreignKey: 'trabajo_social_id', as: 'cronograma' });
CronogramaActividad.hasMany(EvidenciaActividad, { foreignKey: 'actividad_id', as: 'fotos', onDelete: 'CASCADE' });
EvidenciaActividad.belongsTo(CronogramaActividad, { foreignKey: 'actividad_id', as: 'actividad', onDelete: 'CASCADE' });
CronogramaActividad.belongsTo(TrabajoSocialSeleccionado, { foreignKey: 'trabajo_social_id', as: 'trabajoSocial' });
Facultades.hasMany(ProgramasAcademicos, { foreignKey: 'id_facultad' });
ProgramasAcademicos.belongsTo(Facultades, { foreignKey: 'id_facultad' });

TrabajoSocialSeleccionado.belongsTo(Facultades, {
  foreignKey: 'facultad_id',
  as: 'Facultad'  
});
Facultades.hasMany(TrabajoSocialSeleccionado, { foreignKey: 'facultad_id' });
ProgramasAcademicos.belongsTo(Usuario, { foreignKey: 'usuario_id' });
Usuario.hasOne(ProgramasAcademicos, { foreignKey: 'usuario_id' });
Estudiantes.belongsTo(Usuario, { foreignKey: 'id_usuario' });
Usuario.hasOne(Estudiantes, { foreignKey: 'id_usuario', as: 'perfilEstudiante' });

Estudiantes.belongsTo(ProgramasAcademicos, {
  foreignKey: 'programa_academico_id',
  as: 'programa'
});
ProgramasAcademicos.hasMany(Estudiantes, { foreignKey: 'programa_academico_id' });

TrabajoSocialSeleccionado.belongsTo(Estudiantes, {
  foreignKey: 'usuario_id',
  targetKey: 'id_usuario'
});

Estudiantes.hasMany(TrabajoSocialSeleccionado, {
  foreignKey: 'usuario_id',
  sourceKey: 'id_usuario'
});

Docentes.belongsTo(Usuario, { foreignKey: 'id_usuario' });
Usuario.hasOne(Docentes, { foreignKey: 'id_usuario', as: 'perfilDocente' });

Docentes.belongsTo(ProgramasAcademicos, {
  foreignKey: 'programa_academico_id',
  as: 'ProgramaDelDocente'
});
ProgramasAcademicos.hasMany(Docentes, {
  foreignKey: 'programa_academico_id',
  as: 'docentes'
});

TrabajoSocialSeleccionado.hasMany(ObservacionTrabajoSocial, {
  foreignKey: 'trabajo_id',
  as: 'observaciones'
});

ObservacionTrabajoSocial.belongsTo(TrabajoSocialSeleccionado, {
  foreignKey: 'trabajo_id',
  as: 'trabajo'
});


Usuario.hasMany(ObservacionTrabajoSocial, {
  foreignKey: 'usuario_id',
  as: 'observaciones'
});

Usuario.hasMany(DocumentoOficial, {
	foreignKey: 'usuario_carga_id',
	as: 'documentosCargados'
});

DocumentoOficial.belongsTo(Usuario, {
	foreignKey: 'usuario_carga_id',
	as: 'usuarioCarga'
});

ObservacionTrabajoSocial.belongsTo(Usuario, {
  foreignKey: 'usuario_id',
  as: 'autor'
});
TrabajoSocialSeleccionado.hasMany(IntegranteGrupo, { foreignKey: 'trabajo_social_id', as: 'integrantes' });
IntegranteGrupo.belongsTo(TrabajoSocialSeleccionado, { foreignKey: 'trabajo_social_id', as: 'trabajoSocial' });

IntegranteGrupo.belongsTo(Estudiantes, {
  as: 'estudiante', foreignKey: 'estudiante_id', onDelete: 'RESTRICT', onUpdate: 'CASCADE'
});
Estudiantes.hasMany(IntegranteGrupo, {
  as: 'participacionesGrupo', foreignKey: 'estudiante_id', onDelete: 'RESTRICT', onUpdate: 'CASCADE'
});

// La clave compuesta de actividad y trabajo se define en ssu_v2.sql.
for (const [modelo, foreignKey, as] of [
  [CronogramaActividad, 'actividad_id', 'actividad'],
  [TrabajoSocialSeleccionado, 'trabajo_social_id', 'trabajoSocial'],
  [Usuario, 'usuario_id', 'gestor'],
]) {
  const relacion = { foreignKey, onDelete: 'RESTRICT', onUpdate: 'RESTRICT' };
  modelo.hasMany(HabilitacionEvidencia, { ...relacion, as: 'habilitacionesEvidencias' });
  HabilitacionEvidencia.belongsTo(modelo, { ...relacion, as });
}

AutorizacionDosMeses.hasMany(AutorizacionDosMesesDetalle, {
  as: 'detalles', foreignKey: 'autorizacion_id', onDelete: 'RESTRICT', onUpdate: 'RESTRICT'
});
AutorizacionDosMesesDetalle.belongsTo(AutorizacionDosMeses, {
  as: 'autorizacion', foreignKey: 'autorizacion_id', onDelete: 'RESTRICT', onUpdate: 'RESTRICT'
});
AutorizacionDosMesesDetalle.belongsTo(Estudiantes, {
  as: 'estudiante', foreignKey: 'estudiante_id', onDelete: 'RESTRICT', onUpdate: 'RESTRICT'
});

Usuario.hasMany(UsuarioOnboarding, { foreignKey: 'usuario_id', as: 'guias' });
UsuarioOnboarding.belongsTo(Usuario, { foreignKey: 'usuario_id', as: 'usuario' });

module.exports = {
  UsuarioOnboarding,
  AutorizacionDosMeses,
  AutorizacionDosMesesDetalle,
  LaborPrograma,
  Usuario,
  ProgramasAcademicos,
  Estudiantes,
  Docentes,
  LaboresSociales,
  Roles,
  TrabajoSocialSeleccionado,
  BorradorPlan,
  CronogramaActividad,
  EvidenciaActividad,
  HabilitacionEvidencia,
  Facultades,
  IntegranteGrupo,
  LineaDeAccion,
  CartaAceptacion,
  CartaTermino,
  ObservacionTrabajoSocial,
  CertificadoFinalMiembro,
  DocumentoOficial
};
