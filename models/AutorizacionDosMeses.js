const { DataTypes } = require('sequelize');
const db = require('../config/database');

module.exports = db.define('AutorizacionDosMeses', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  trabajo_social_id: { type: DataTypes.INTEGER, allowNull: false },
  vigente: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  gestor_id: { type: DataTypes.INTEGER, allowNull: false },
  numero_autorizacion: { type: DataTypes.STRING(100), allowNull: false },
  fecha_autorizacion: { type: DataTypes.DATEONLY, allowNull: false },
  motivo: { type: DataTypes.TEXT, allowNull: false },
  fecha_registro: { type: DataTypes.DATE, defaultValue: db.literal('CURRENT_TIMESTAMP') },
}, { tableName: 'autorizaciones_dos_meses', timestamps: false });
