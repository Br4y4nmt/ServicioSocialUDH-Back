const { Model, DataTypes, col } = require('sequelize');
const sequelize = require('../config/database');
const ProgramasAcademicos = require('./ProgramasAcademicos');
class Estudiantes extends Model {
  // Alias de la consulta conDatosUsuario. No son columnas del perfil académico.
  get email() { return this.getDataValue('email'); }
  get dni() { return this.getDataValue('dni'); }
  get celular() { return this.getDataValue('celular'); }

  static crearParaUsuario(usuario, datosAcademicos, transaction) {
    return this.create({
      ...datosAcademicos,
      id_usuario: usuario.id_usuario
    }, { transaction });
  }
}

Estudiantes.init({
  id_estudiante: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  nombre_estudiante: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  codigo: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true,
  },
  programa_academico_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: ProgramasAcademicos,
      key: 'id_programa'
    }
  },
  sede: {
  type: DataTypes.ENUM('HUÁNUCO', 'LEONCIO PRADO'),
  allowNull: true,
  defaultValue: null,
  },

  modalidad: {
    type: DataTypes.ENUM('PRESENCIAL', 'SEMI-PRESENCIAL'),
    allowNull: true,
    defaultValue: null
  },
  estado: {
  type: DataTypes.ENUM('ATENDIDO', 'NO_ATENDIDO'),
  allowNull: false,
  defaultValue: 'NO_ATENDIDO',
},
  id_usuario: {
    type: DataTypes.INTEGER,
    unique: true,
    allowNull: false,
    references: {
      model: 'usuario',
      key: 'id_usuario'
    }
  }
}, {
  sequelize,
  modelName: 'Estudiantes',
  tableName: 'estudiantes',
  scopes: {
    conDatosUsuario: {
      // Mantener el contrato del perfil sin exponer otros campos de la cuenta.
      attributes: {
        include: [
          [col('Usuario.email'), 'email'],
          [col('Usuario.dni'), 'dni'],
          [col('Usuario.whatsapp'), 'celular'],
        ],
      },
      include: [{ association: 'Usuario', attributes: [], required: true }],
    },
  },
  timestamps: false,
});

module.exports = Estudiantes;
