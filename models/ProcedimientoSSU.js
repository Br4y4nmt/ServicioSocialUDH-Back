const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');

function rechazarCambio() {
  throw Object.assign(new Error('El historial administrativo solo admite registros nuevos.'), {
    code: 'HISTORIAL_INMUTABLE', status: 405,
  });
}

// Las correcciones se registran como operaciones nuevas. Estas restricciones
// también se aplican cuando el servicio desactiva los hooks de Sequelize.
class ProcedimientoSSU extends Model {
  static async update() { rechazarCambio(); }
  static async destroy() { rechazarCambio(); }
  static async truncate() { rechazarCambio(); }
  static async upsert() { rechazarCambio(); }
  static async increment() { rechazarCambio(); }
  static async decrement() { rechazarCambio(); }
  static async drop() { rechazarCambio(); }

  static async bulkCreate(registros, opciones = {}) {
    if (opciones.updateOnDuplicate) rechazarCambio();
    return super.bulkCreate(registros, opciones);
  }

  async save(opciones = {}) {
    if (!this.isNewRecord || opciones.updateOnDuplicate) rechazarCambio();
    return super.save(opciones);
  }

  async update() { rechazarCambio(); }
  async destroy() { rechazarCambio(); }
  async increment() { rechazarCambio(); }
  async decrement() { rechazarCambio(); }
}

ProcedimientoSSU.init({
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  tipo: { type: DataTypes.STRING(50), allowNull: false },
  trabajo_social_id: { type: DataTypes.INTEGER, allowNull: false },
  gestor_id: { type: DataTypes.INTEGER, allowNull: false },
  fecha: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  motivo: { type: DataTypes.STRING(1000), allowNull: false },
  autorizacion: { type: DataTypes.STRING(255), allowNull: false },
  detalle: { type: DataTypes.JSON, allowNull: false },
}, { sequelize, modelName: 'ProcedimientoSSU', tableName: 'procedimientos_ssu', timestamps: false });

module.exports = ProcedimientoSSU;
