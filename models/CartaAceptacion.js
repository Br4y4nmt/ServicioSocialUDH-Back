const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class CartaAceptacion extends Model {}

CartaAceptacion.init({
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  trabajo_id: {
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
  nombre_archivo_pdf: {
    type: DataTypes.STRING,
    allowNull: false
  }
}, {
  sequelize,
  modelName: 'CartaAceptacion',
  tableName: 'cartas_aceptacion',
  indexes: [{ name: 'uq_ca_trabajo_estudiante', unique: true, fields: ['trabajo_id', 'estudiante_id'] }],
  timestamps: true
});

module.exports = CartaAceptacion;
