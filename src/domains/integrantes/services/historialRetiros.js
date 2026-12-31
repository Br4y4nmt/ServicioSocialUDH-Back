const Procedimiento = require('../../../../models/ProcedimientoSSU');
const Usuario = require('../../../../models/Usuario');

module.exports = async function historialRetiros(req, res) {
  try {
    const pagina = Math.max(1, Math.min(100000, parseInt(req.query.pagina, 10) || 1));
    const { rows, count } = await Procedimiento.findAndCountAll({
      where: { tipo: 'retiro_integrante' }, order: [['id', 'DESC']], limit: 10, offset: (pagina - 1) * 10,
    });
    const usuarios = await Usuario.findAll({
      where: { id_usuario: rows.map(r => r.gestor_id) }, attributes: ['id_usuario', 'email'],
    });
    const correos = new Map(usuarios.map(u => [u.id_usuario, u.email]));
    const retiros = rows.map(r => {
      const detalle = typeof r.detalle === 'string' ? JSON.parse(r.detalle) : r.detalle;
      return {
        id: r.id, trabajo: r.trabajo_social_id, gestor: correos.get(r.gestor_id) || 'Usuario #' + r.gestor_id,
        fecha: r.fecha, motivo: r.motivo, autorizacion: r.autorizacion, codigo: detalle.codigo,
        nombre: detalle.nombre, responsable: detalle.responsable, modalidad: detalle.modalidad_final,
      };
    });
    res.set('Cache-Control', 'no-store').json({ retiros, total: count, paginas: Math.ceil(count / 10) });
  } catch (error) {
    console.error('Error al consultar retiros:', error);
    res.status(500).json({ message: 'No se pudo consultar el historial de retiros.' });
  }
};
