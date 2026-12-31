const { DataTypes, Op, literal } = require('sequelize');
const sequelize = require('../config/database');

const Foto = sequelize.define('EvidenciaActividad', {
  actividad_id: {
    type: DataTypes.INTEGER, allowNull: false,
    references: { model: 'cronograma_actividades', key: 'id' }, onDelete: 'CASCADE',
  },
  posicion: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, validate: { isIn: [[1, 2, 3]] } },
  archivo: { type: DataTypes.STRING, allowNull: false, unique: true },
}, {
  tableName: 'evidencias_actividades', timestamps: false,
  indexes: [{ name: 'uq_foto_actividad', unique: true, fields: ['actividad_id', 'posicion'] }],
});

Foto.filtroActividad = conFotos => ({
  [conFotos ? Op.in : Op.notIn]: literal('(SELECT actividad_id FROM evidencias_actividades)'),
});

Foto.porActividad = async (filas, transaction) => {
  const grupos = new Map();
  if (!filas.length) return grupos;
  const fotos = await Foto.findAll({
    where: { actividad_id: filas.map(f => f.id) },
    order: [['posicion', 'ASC']], transaction, raw: true,
  });
  for (const foto of fotos) {
    if (!grupos.has(foto.actividad_id)) grupos.set(foto.actividad_id, []);
    grupos.get(foto.actividad_id).push(foto.archivo);
  }
  return grupos;
};

module.exports = Foto;
