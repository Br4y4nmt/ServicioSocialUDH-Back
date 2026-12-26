const { DataTypes } = require('sequelize');
const db = require('../config/database');

module.exports = db.define('LaborPrograma', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  labor_social_id: { type: DataTypes.INTEGER, allowNull: false },
  programa_academico_id: { type: DataTypes.INTEGER, allowNull: false }
}, {
  tableName: 'labores_programas', timestamps: false,
  indexes: [{ unique: true, fields: ['labor_social_id', 'programa_academico_id'] }]
});
