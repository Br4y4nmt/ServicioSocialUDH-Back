CREATE TABLE IF NOT EXISTS lecturas_comunicados_ssu (
  comunicado_id INT UNSIGNED NOT NULL,
  usuario_id INT NOT NULL,
  leido_en DATETIME NULL,
  visualizado_en DATETIME NULL,
  PRIMARY KEY (comunicado_id, usuario_id),
  KEY ix_lecturas_usuario (usuario_id),
  FOREIGN KEY (comunicado_id) REFERENCES comunicados_ssu(id) ON DELETE CASCADE,
  FOREIGN KEY (usuario_id) REFERENCES usuario(id_usuario) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
