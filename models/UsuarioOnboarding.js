const { DataTypes } = require('sequelize');
const db = require('../config/database');

module.exports = db.define('UsuarioOnboarding', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  usuario_id: {
    type: DataTypes.INTEGER, allowNull: false,
    references: { model: 'usuario', key: 'id_usuario' },
    onDelete: 'CASCADE', onUpdate: 'CASCADE',
  },
  guia: { type: DataTypes.STRING(100), allowNull: false },
  version: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false },
  paso_actual: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false },
  estado: { type: DataTypes.ENUM('en_progreso', 'completado', 'omitido'), allowNull: false },
  revision: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
  fecha: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, {
  tableName: 'usuario_onboarding',
  timestamps: false,
  indexes: [{ name: 'uq_onboarding_usuario_guia_version', unique: true, fields: ['usuario_id', 'guia', 'version'] }],
});
