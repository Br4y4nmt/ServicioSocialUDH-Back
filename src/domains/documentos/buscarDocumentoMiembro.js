// Los enlaces de verificacion ya emitidos identifican al estudiante por codigo.
module.exports = function buscarDocumentoMiembro(modelo, trabajoId, codigo) {
  if (typeof codigo !== 'string' || !/^\d{1,20}$/.test(codigo)) return null;
  return modelo.findOne({
    where: { trabajo_id: trabajoId },
    attributes: ['nombre_archivo_pdf'],
    include: [{ association: 'estudiante', attributes: [], required: true, where: { codigo } }]
  });
};
