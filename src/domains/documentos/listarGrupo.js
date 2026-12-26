module.exports = async function listarGrupo(modelo, valor, validarTrabajo) {
  const trabajoId = Number(valor);
  if (!Number.isInteger(trabajoId) || trabajoId <= 0) {
    throw Object.assign(new Error('trabajo_id inválido'), { statusCode: 400 });
  }
  if (validarTrabajo && !(await validarTrabajo(trabajoId))) return [];

  const documentos = await modelo.findAll({
    where: { trabajo_id: trabajoId },
    attributes: ['nombre_archivo_pdf'],
    include: [{ association: 'estudiante', required: true, attributes: ['codigo', 'nombre_estudiante'] }],
    order: [['id', 'ASC']]
  });

  return documentos.map(({ nombre_archivo_pdf, estudiante }) => ({
    nombre_archivo_pdf,
    codigo_universitario: estudiante.codigo,
    nombre_completo: estudiante.nombre_estudiante
  }));
};
