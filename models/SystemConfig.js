const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class SystemConfig extends Model {}

SystemConfig.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    master_password_hash: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    registro_habilitado: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },

    inicio_servicio_social_habilitado: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },

    subida_plan_servicio_social_habilitada: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },

    dias_sin_avance: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: true },
    dias_anticipacion: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false, defaultValue: 5 },
    dias_entrega: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false, defaultValue: 10 },
    dias_correccion: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false, defaultValue: 2 },

    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    modelName: 'SystemConfig',
    tableName: 'system_config',
    timestamps: false,
  }
);

module.exports = SystemConfig;