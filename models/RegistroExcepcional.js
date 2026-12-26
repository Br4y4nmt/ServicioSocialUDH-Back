const { DataTypes } = require('sequelize');
const db = require('../config/database');
const Trabajo = require('./TrabajoSocialSeleccionado');
const Usuario = require('./Usuario');

const Registro = db.define('RegistroExcepcional', {
  id_registro_excepcional: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  trabajo_social_id: { type: DataTypes.INTEGER, allowNull: false, unique: true },
  gestor_id: { type: DataTypes.INTEGER, allowNull: false },
  motivo: { type: DataTypes.TEXT, allowNull: false },
  numero_autorizacion: { type: DataTypes.STRING(100), allowNull: false },
  documento_autorizacion: { type: DataTypes.STRING, allowNull: false },
  fecha_autorizacion: { type: DataTypes.DATEONLY, allowNull: false },
  fecha_registro: { type: DataTypes.DATE, allowNull: false, defaultValue: db.literal('CURRENT_TIMESTAMP') }
}, { tableName: 'registros_excepcionales', timestamps: false });

Registro.belongsTo(Trabajo, { as: 'trabajo', foreignKey: 'trabajo_social_id', onDelete: 'RESTRICT' });
Registro.belongsTo(Usuario, { as: 'gestor', foreignKey: 'gestor_id', onDelete: 'RESTRICT' });
module.exports = Registro;
