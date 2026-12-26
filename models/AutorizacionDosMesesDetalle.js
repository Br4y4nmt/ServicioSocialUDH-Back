const { DataTypes } = require('sequelize');
const db = require('../config/database');

module.exports = db.define('AutorizacionDosMesesDetalle', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  autorizacion_id: { type: DataTypes.INTEGER, allowNull: false },
  estudiante_id: { type: DataTypes.INTEGER, allowNull: false },
  rol: { type: DataTypes.ENUM('responsable', 'integrante'), allowNull: false },
  cursos_culminados: { type: DataTypes.BOOLEAN, allowNull: false },
  solo_ssu_pendiente: { type: DataTypes.BOOLEAN, allowNull: false }
}, {
  tableName: 'autorizaciones_dos_meses_detalle',
  timestamps: false,
  indexes: [{ name: 'uq_dos_meses_estudiante', unique: true, fields: ['autorizacion_id', 'estudiante_id'] }]
});
