const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// El trabajo identifica al responsable. El borrador no cambia la conformidad del plan.
module.exports = sequelize.define('BorradorPlan', {
  trabajo_social_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    allowNull: false,
    references: { model: 'trabajo_social_seleccionado', key: 'id' },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  },
  campos: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: {},
    validate: {
      esObjeto(valor) {
        if (typeof valor !== 'object' || Array.isArray(valor) || valor === null) {
          throw new Error('Los campos del borrador deben ser un objeto.');
        }
      },
    },
  },
  actividades: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: [],
    validate: {
      esLista(valor) {
        if (!Array.isArray(valor)) throw new Error('El cronograma debe ser una lista.');
      },
    },
  },
  paso_actual: {
    type: DataTypes.TINYINT.UNSIGNED,
    allowNull: false,
    defaultValue: 1,
    validate: { isInt: true, min: 1, max: 6 },
  },
  // Nombre interno del PDF en privado/borradores_plan, sin ruta pública.
  archivo_convenio: { type: DataTypes.STRING(255), allowNull: true },
}, {
  tableName: 'borradores_plan',
  timestamps: true,
  version: true,
});
