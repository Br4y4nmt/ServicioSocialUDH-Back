const { DataTypes } = require('sequelize');
const db = require('../config/database');

module.exports = db.define('PeriodoAcademico', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  nombre: { type: DataTypes.STRING(60), allowNull: false, unique: true },
  inicio: { type: DataTypes.DATEONLY, allowNull: false },
  fin: { type: DataTypes.DATEONLY, allowNull: false },
}, { tableName: 'periodos_academicos', timestamps: false });
