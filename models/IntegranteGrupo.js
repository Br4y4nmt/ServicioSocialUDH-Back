const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class IntegranteGrupo extends Model {}

IntegranteGrupo.init(
  {
    id_integrante: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },

    trabajo_social_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'trabajo_social_seleccionado',
        key: 'id'
      },
      onDelete: 'CASCADE'
    },

    estudiante_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'estudiantes', key: 'id_estudiante' },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE'
    },

    estado: {
      type: DataTypes.STRING(30),
      allowNull: false,
      defaultValue: 'NO_ATENDIDO'
    }
  },
  {
    sequelize,
    modelName: 'IntegranteGrupo',
    tableName: 'integrantes_grupo',
    timestamps: true,
    indexes: [{
      name: 'uq_integrantes_trabajo_estudiante',
      unique: true,
      fields: ['trabajo_social_id', 'estudiante_id']
    }]
  }
);

module.exports = IntegranteGrupo;