function programaConFacultad() {
  return {
    association: 'programa',
    attributes: ['id_programa', 'nombre_programa', 'id_facultad'],
    include: [{ association: 'Facultade', attributes: ['id_facultad', 'nombre_facultad'] }]
  };
}

// Conservar el formato del perfil que consumen los formularios y listados.
function perfilAcademico({ programa, ...perfil }) {
  return {
    ...perfil,
    facultad_id: programa?.id_facultad ?? null,
    facultad: programa?.Facultade ?? null,
    programa: programa ? { id_programa: programa.id_programa, nombre_programa: programa.nombre_programa } : null
  };
}

module.exports = { programaConFacultad, perfilAcademico };
