const { DataTypes } = require('sequelize');
const db = require('../config/database');

module.exports = db.define('NotificacionSSU', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  clave: { type: DataTypes.CHAR(64), unique: true, allowNull: false },
  usuario_id: { type: DataTypes.INTEGER, allowNull: false },
  trabajo_social_id: { type: DataTypes.INTEGER, allowNull: false },
  tipo: DataTypes.STRING(40),
  titulo: DataTypes.STRING(120),
  mensaje: DataTypes.TEXT,
  vigente: { type: DataTypes.BOOLEAN, defaultValue: true },
  fecha_lectura: DataTypes.DATE,
}, { tableName: 'notificaciones_ssu', updatedAt: false });
