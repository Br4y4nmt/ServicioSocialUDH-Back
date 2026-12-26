const { DataTypes } = require('sequelize');
const db = require('../config/database');

// Una fila por autorización. El número de omisión incluye vencimientos sin habilitación.
module.exports = db.define('HabilitacionEvidencia', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  trabajo_social_id: { type: DataTypes.INTEGER, allowNull: false },
  actividad_id: { type: DataTypes.INTEGER, allowNull: false },
  usuario_id: { type: DataTypes.INTEGER, allowNull: false },
  numero_omision: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, validate: { min: 1 } },
  numero_habilitacion: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, validate: { min: 1 } },
  tipo_plazo: { type: DataTypes.ENUM('entrega', 'correccion'), allowNull: false },
  motivo: { type: DataTypes.TEXT, allowNull: false, validate: { notEmpty: true } },
  documento_autorizacion: { type: DataTypes.STRING(255), allowNull: false, validate: { notEmpty: true } },
  fecha_limite_anterior: { type: DataTypes.DATE(3), allowNull: false },
  fecha_habilitacion: { type: DataTypes.DATE(3), allowNull: false, defaultValue: DataTypes.NOW },
  nueva_fecha_limite: { type: DataTypes.DATE(3), allowNull: false },
}, {
  tableName: 'habilitaciones_evidencias',
  timestamps: false,
  indexes: [
    { name: 'uq_he_turno', unique: true, fields: ['trabajo_social_id', 'numero_habilitacion'] },
    { name: 'uq_he_omision', unique: true, fields: ['trabajo_social_id', 'numero_omision'] },
    { name: 'uq_he_vencimiento', unique: true, fields: ['actividad_id', 'tipo_plazo', 'fecha_limite_anterior'] },
  ],
  validate: {
    validarFechas() {
      if (!(this.fecha_limite_anterior < this.fecha_habilitacion && this.fecha_habilitacion < this.nueva_fecha_limite)) {
        throw new Error('El plazo anterior debe haber vencido y el nuevo límite debe ser posterior a la habilitación.');
      }
    },
  },
});
