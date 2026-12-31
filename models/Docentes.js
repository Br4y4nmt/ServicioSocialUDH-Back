const { Model, DataTypes, col } = require('sequelize');
const sequelize = require('../config/database');
const ProgramasAcademicos = require('./ProgramasAcademicos');  

class Docentes extends Model {
  static conContacto(docente, usuario) {
    return { ...docente.toJSON(), email: usuario.email, dni: usuario.dni, celular: usuario.whatsapp };
  }
}

Docentes.init({
  id_docente: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  nombre_docente: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  programa_academico_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: ProgramasAcademicos,
      key: 'id_programa'
    }
  },
  id_usuario: {
    type: DataTypes.INTEGER,
    unique: true,
    allowNull: false,
    references: {
      model: 'usuario',
      key: 'id_usuario'
    },
    onDelete: 'NO ACTION',
    onUpdate: 'CASCADE'
  },
  firma_digital: {
    type: DataTypes.STRING(255),
    allowNull: true, 
  }
}, {
  sequelize,
  modelName: 'Docentes',
  tableName: 'docentes',
  scopes: {
    conDatosUsuario: {
      attributes: {
        include: [
          [col('Usuario.email'), 'email'],
          [col('Usuario.dni'), 'dni'],
          [col('Usuario.whatsapp'), 'celular']
        ]
      },
      include: [{ association: 'Usuario', attributes: [], required: true }]
    }
  },
  timestamps: false,
});

module.exports = Docentes;
