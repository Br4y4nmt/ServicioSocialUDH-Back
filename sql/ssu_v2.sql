-- Servicio Social UDH V2. Actualización de una base existente en MySQL 8.
-- Hacer una copia de seguridad y seleccionar la base correcta antes de importar.
-- Ejecutar antes del despliegue. Los cambios de esquema no se revierten en bloque.
-- Se omiten objetos existentes por nombre. Revisar sus definiciones si hubo cambios manuales.
-- Al repetir el script se reevaluarán las inscripciones sin periodo con una única coincidencia.
SELECT DATABASE() AS base_seleccionada, VERSION() AS version_servidor;

SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'labores_sociales' AND COLUMN_NAME = 'min_integrantes'),
  'SELECT ''labores_sociales.min_integrantes ya existe'' AS estado',
  'ALTER TABLE labores_sociales ADD COLUMN min_integrantes INT NOT NULL DEFAULT 2'
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'labores_sociales' AND COLUMN_NAME = 'max_integrantes'),
  'SELECT ''labores_sociales.max_integrantes ya existe'' AS estado',
  'ALTER TABLE labores_sociales ADD COLUMN max_integrantes INT NOT NULL DEFAULT 11'
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'labores_sociales' AND COLUMN_NAME = 'tipo_pertinencia'),
  'SELECT ''labores_sociales.tipo_pertinencia ya existe'' AS estado',
  'ALTER TABLE labores_sociales ADD COLUMN tipo_pertinencia ENUM(''sin_clasificar'',''especifica'',''transversal'') NOT NULL DEFAULT ''sin_clasificar'''
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'cronograma_actividades' AND COLUMN_NAME = 'horas'),
  'SELECT ''cronograma_actividades.horas ya existe'' AS estado',
  'ALTER TABLE cronograma_actividades ADD COLUMN horas DECIMAL(8,2) NULL'
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

CREATE TABLE IF NOT EXISTS labores_programas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  labor_social_id INT NOT NULL,
  programa_academico_id INT NOT NULL,
  CONSTRAINT uq_labor_programa UNIQUE (labor_social_id, programa_academico_id),
  CONSTRAINT fk_lp_labor FOREIGN KEY (labor_social_id)
    REFERENCES labores_sociales(id_labores) ON DELETE CASCADE,
  CONSTRAINT fk_lp_programa FOREIGN KEY (programa_academico_id)
    REFERENCES programas_academicos(id_programa) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS registros_excepcionales (
  id_registro_excepcional INT AUTO_INCREMENT PRIMARY KEY,
  trabajo_social_id INT NOT NULL,
  gestor_id INT NOT NULL,
  motivo TEXT NOT NULL,
  numero_autorizacion VARCHAR(100) NOT NULL,
  documento_autorizacion VARCHAR(255) NOT NULL,
  fecha_autorizacion DATE NOT NULL,
  fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_excepcional_trabajo UNIQUE (trabajo_social_id),
  CONSTRAINT fk_excepcional_trabajo FOREIGN KEY (trabajo_social_id)
    REFERENCES trabajo_social_seleccionado(id) ON DELETE RESTRICT,
  CONSTRAINT fk_excepcional_gestor FOREIGN KEY (gestor_id)
    REFERENCES usuario(id_usuario) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS borradores_plan (
  trabajo_social_id INT NOT NULL PRIMARY KEY,
  campos JSON NOT NULL,
  actividades JSON NOT NULL,
  paso_actual TINYINT UNSIGNED NOT NULL DEFAULT 1,
  archivo_convenio VARCHAR(255) NULL,
  version INT NOT NULL DEFAULT 0,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_borrador_paso CHECK (paso_actual BETWEEN 1 AND 6),
  CONSTRAINT chk_borrador_campos CHECK (JSON_TYPE(campos) = 'OBJECT'),
  CONSTRAINT chk_borrador_actividades CHECK (JSON_TYPE(actividades) = 'ARRAY'),
  CONSTRAINT fk_borrador_trabajo FOREIGN KEY (trabajo_social_id)
    REFERENCES trabajo_social_seleccionado(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS autorizaciones_dos_meses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  trabajo_social_id INT NOT NULL,
  vigente BOOLEAN NOT NULL DEFAULT TRUE,
  gestor_id INT NOT NULL,
  numero_autorizacion VARCHAR(100) NOT NULL,
  fecha_autorizacion DATE NOT NULL,
  motivo TEXT NOT NULL,
  fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (trabajo_social_id) REFERENCES trabajo_social_seleccionado(id) ON DELETE RESTRICT,
  FOREIGN KEY (gestor_id) REFERENCES usuario(id_usuario) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Plazos de evidencias
-- Los cronogramas anteriores conservan 5/10/2.
SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'system_config' AND COLUMN_NAME = 'dias_anticipacion'),
  'SELECT ''system_config.dias_anticipacion ya existe'' AS estado',
  'ALTER TABLE system_config ADD COLUMN dias_anticipacion SMALLINT UNSIGNED NOT NULL DEFAULT 5'
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'system_config' AND COLUMN_NAME = 'dias_entrega'),
  'SELECT ''system_config.dias_entrega ya existe'' AS estado',
  'ALTER TABLE system_config ADD COLUMN dias_entrega SMALLINT UNSIGNED NOT NULL DEFAULT 10'
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'system_config' AND COLUMN_NAME = 'dias_correccion'),
  'SELECT ''system_config.dias_correccion ya existe'' AS estado',
  'ALTER TABLE system_config ADD COLUMN dias_correccion SMALLINT UNSIGNED NOT NULL DEFAULT 2'
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'cronograma_actividades' AND COLUMN_NAME = 'plazos_evidencia'),
  'SELECT ''cronograma_actividades.plazos_evidencia ya existe'' AS estado',
  'ALTER TABLE cronograma_actividades ADD COLUMN plazos_evidencia JSON NULL'
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

-- Habilitaciones excepcionales de evidencias
-- 5.2.2. Fechas en UTC con precisión de milisegundos.
SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.STATISTICS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'cronograma_actividades' AND INDEX_NAME = 'uq_cronograma_trabajo_actividad'),
  'SELECT ''cronograma_actividades.uq_cronograma_trabajo_actividad ya existe'' AS estado',
  'ALTER TABLE cronograma_actividades ADD UNIQUE INDEX uq_cronograma_trabajo_actividad (trabajo_social_id, id)'
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

CREATE TABLE IF NOT EXISTS habilitaciones_evidencias (
  id INT NOT NULL AUTO_INCREMENT,
  trabajo_social_id INT NOT NULL,
  actividad_id INT NOT NULL,
  usuario_id INT NOT NULL,
  numero_omision INT UNSIGNED NOT NULL,
  numero_habilitacion INT UNSIGNED NOT NULL,
  tipo_plazo ENUM('entrega','correccion') NOT NULL,
  motivo TEXT NOT NULL,
  documento_autorizacion VARCHAR(255) NOT NULL,
  fecha_limite_anterior DATETIME(3) NOT NULL,
  fecha_habilitacion DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  nueva_fecha_limite DATETIME(3) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_he_turno (trabajo_social_id, numero_habilitacion),
  UNIQUE KEY uq_he_omision (trabajo_social_id, numero_omision),
  UNIQUE KEY uq_he_vencimiento (actividad_id, tipo_plazo, fecha_limite_anterior),
  KEY idx_he_trabajo_actividad (trabajo_social_id, actividad_id),
  CONSTRAINT fk_he_actividad FOREIGN KEY (trabajo_social_id, actividad_id)
    REFERENCES cronograma_actividades (trabajo_social_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_he_trabajo FOREIGN KEY (trabajo_social_id)
    REFERENCES trabajo_social_seleccionado (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_he_gestor FOREIGN KEY (usuario_id)
    REFERENCES usuario (id_usuario) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT ck_he_numeros CHECK (numero_omision > 0 AND numero_habilitacion > 0),
  CONSTRAINT ck_he_plazo CHECK (tipo_plazo IN ('entrega','correccion')),
  CONSTRAINT ck_he_fechas CHECK (fecha_limite_anterior < fecha_habilitacion AND fecha_habilitacion < nueva_fecha_limite),
  CONSTRAINT ck_he_respaldo CHECK (CHAR_LENGTH(TRIM(motivo)) > 0 AND CHAR_LENGTH(TRIM(documento_autorizacion)) > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Procedimientos administrativos
CREATE TABLE IF NOT EXISTS procedimientos_ssu (
  id INT NOT NULL AUTO_INCREMENT,
  tipo VARCHAR(50) NOT NULL,
  trabajo_social_id INT NOT NULL,
  gestor_id INT NOT NULL,
  fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  motivo VARCHAR(1000) NOT NULL,
  autorizacion VARCHAR(255) NOT NULL,
  detalle JSON NOT NULL,
  PRIMARY KEY (id),
  INDEX idx_procedimiento_trabajo (trabajo_social_id, tipo),
  INDEX idx_procedimiento_tipo (tipo, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Anulación de registros
SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'trabajo_social_seleccionado' AND COLUMN_NAME = 'anulado_en'),
  'SELECT ''trabajo_social_seleccionado.anulado_en ya existe'' AS estado',
  'ALTER TABLE trabajo_social_seleccionado ADD COLUMN anulado_en DATETIME NULL DEFAULT NULL'
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

-- Periodos académicos
CREATE TABLE IF NOT EXISTS periodos_academicos (
  id INT NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(60) NOT NULL,
  inicio DATE NOT NULL,
  fin DATE NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_periodo_nombre (nombre),
  CONSTRAINT chk_periodo_fechas CHECK (inicio <= fin)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Periodo de inscripción
SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'trabajo_social_seleccionado' AND COLUMN_NAME = 'periodo_academico_id'),
  'SELECT ''trabajo_social_seleccionado.periodo_academico_id ya existe'' AS estado',
  'ALTER TABLE trabajo_social_seleccionado ADD COLUMN periodo_academico_id INT NULL'
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.STATISTICS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'trabajo_social_seleccionado' AND INDEX_NAME = 'idx_trabajo_periodo'),
  'SELECT ''trabajo_social_seleccionado.idx_trabajo_periodo ya existe'' AS estado',
  'ALTER TABLE trabajo_social_seleccionado ADD INDEX idx_trabajo_periodo (periodo_academico_id)'
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.TABLE_CONSTRAINTS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'trabajo_social_seleccionado' AND CONSTRAINT_NAME = 'fk_trabajo_periodo'),
  'SELECT ''trabajo_social_seleccionado.fk_trabajo_periodo ya existe'' AS estado',
  'ALTER TABLE trabajo_social_seleccionado ADD CONSTRAINT fk_trabajo_periodo FOREIGN KEY (periodo_academico_id)
    REFERENCES periodos_academicos(id) ON DELETE RESTRICT ON UPDATE RESTRICT'
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

-- Solo históricos sin periodo y con una coincidencia única. createdAt se guarda en UTC.
UPDATE trabajo_social_seleccionado t
JOIN periodos_academicos p
  ON DATE(DATE_SUB(t.createdAt, INTERVAL 5 HOUR)) BETWEEN p.inicio AND p.fin
LEFT JOIN periodos_academicos otro
  ON otro.id <> p.id AND DATE(DATE_SUB(t.createdAt, INTERVAL 5 HOUR)) BETWEEN otro.inicio AND otro.fin
SET t.periodo_academico_id = p.id
WHERE t.periodo_academico_id IS NULL AND otro.id IS NULL;

-- Seguimiento de avances
SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'system_config' AND COLUMN_NAME = 'dias_sin_avance'),
  'SELECT ''system_config.dias_sin_avance ya existe'' AS estado',
  'ALTER TABLE system_config ADD COLUMN dias_sin_avance SMALLINT UNSIGNED NULL'
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;
SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'trabajo_social_seleccionado' AND COLUMN_NAME = 'ultimo_avance'),
  'SELECT ''trabajo_social_seleccionado.ultimo_avance ya existe'' AS estado',
  'ALTER TABLE trabajo_social_seleccionado ADD COLUMN ultimo_avance DATETIME NULL'
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

-- Envíos de correo
CREATE TABLE IF NOT EXISTS envios_correo_ssu (
  clave CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  usuario_id INT NOT NULL,
  tipo VARCHAR(40) NOT NULL,
  trabajo_id INT NOT NULL,
  actividad_id INT NULL,
  intentos INT UNSIGNED NOT NULL DEFAULT 0,
  proximo_intento DATETIME NOT NULL,
  reserva CHAR(36) NULL,
  enviado_en DATETIME NULL,
  ultimo_error VARCHAR(60) NULL,
  PRIMARY KEY (clave),
  INDEX idx_correo_usuario (usuario_id, tipo),
  INDEX idx_correo_reserva (reserva)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Notificaciones
CREATE TABLE IF NOT EXISTS notificaciones_ssu (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  clave CHAR(64) CHARACTER SET ascii NOT NULL UNIQUE,
  usuario_id INT NOT NULL,
  trabajo_social_id INT NOT NULL,
  tipo VARCHAR(40) NOT NULL,
  titulo VARCHAR(120) NOT NULL,
  mensaje TEXT NOT NULL,
  vigente TINYINT(1) NOT NULL DEFAULT 1,
  fecha_lectura DATETIME NULL,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX ix_usuario_avisos (usuario_id, vigente, id),
  INDEX ix_vigentes (vigente, id),
  CONSTRAINT fk_avisos_usuario FOREIGN KEY (usuario_id) REFERENCES usuario(id_usuario) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Comunicados
CREATE TABLE IF NOT EXISTS comunicados_ssu (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  titulo VARCHAR(120) NOT NULL,
  contenido TEXT NOT NULL,
  gestor_id INT NOT NULL,
  publicado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  retirado_en DATETIME NULL,
  retirado_por INT NULL,
  INDEX ix_comunicados_vigentes (retirado_en, id),
  FOREIGN KEY (gestor_id) REFERENCES usuario(id_usuario),
  FOREIGN KEY (retirado_por) REFERENCES usuario(id_usuario)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'comunicados_ssu' AND COLUMN_NAME = 'destinatario'),
  'SELECT 1',
  'ALTER TABLE comunicados_ssu ADD COLUMN destinatario ENUM(''todos'',''alumno'',''docente supervisor'',''programa-academico'',''gestor-udh'') NOT NULL DEFAULT ''todos'''
);
PREPARE ssu_destinos FROM @ssu_ddl;
EXECUTE ssu_destinos;
DEALLOCATE PREPARE ssu_destinos;

CREATE TABLE IF NOT EXISTS adjuntos_comunicados_ssu (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  comunicado_id INT UNSIGNED NOT NULL,
  nombre VARCHAR(180) NOT NULL,
  tipo VARCHAR(32) NOT NULL,
  tamano INT UNSIGNED NOT NULL,
  datos MEDIUMBLOB NOT NULL,
  FOREIGN KEY (comunicado_id) REFERENCES comunicados_ssu(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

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

SET @ddl = IF(EXISTS (
  SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE()
    AND table_name = 'lecturas_comunicados_ssu' AND column_name = 'visualizado_en'
), 'SELECT 1', 'ALTER TABLE lecturas_comunicados_ssu MODIFY leido_en DATETIME NULL, ADD COLUMN visualizado_en DATETIME NULL');
PREPARE cambio FROM @ddl;
EXECUTE cambio;
DEALLOCATE PREPARE cambio;

SET @ddl = IF(EXISTS (
  SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE()
    AND table_name = 'comunicados_ssu' AND column_name = 'prioridad'
), 'SELECT 1', 'ALTER TABLE comunicados_ssu ADD COLUMN prioridad ENUM(''informativo'',''importante'',''urgente'') NOT NULL DEFAULT ''informativo''');
PREPARE cambio FROM @ddl;
EXECUTE cambio;
DEALLOCATE PREPARE cambio;

SET @ddl = IF(EXISTS (
  SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE()
    AND table_name = 'comunicados_ssu' AND column_name = 'inicio_en'
), 'SELECT 1', 'ALTER TABLE comunicados_ssu ADD COLUMN inicio_en DATETIME NULL');
PREPARE cambio FROM @ddl;
EXECUTE cambio;
DEALLOCATE PREPARE cambio;

SET @ddl = IF(EXISTS (
  SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE()
    AND table_name = 'comunicados_ssu' AND column_name = 'fin_en'
), 'SELECT 1', 'ALTER TABLE comunicados_ssu ADD COLUMN fin_en DATETIME NULL');
PREPARE cambio FROM @ddl;
EXECUTE cambio;
DEALLOCATE PREPARE cambio;

-- Control de duplicados
-- Las filas anteriores conservan sus valores y quedan sin clave.
SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'contactos' AND COLUMN_NAME = 'clave_envio'),
  'SELECT ''contactos.clave_envio ya existe'' AS estado',
  'ALTER TABLE contactos ADD COLUMN clave_envio CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL'
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'contactos' AND COLUMN_NAME = 'estado_correo'),
  'SELECT ''contactos.estado_correo ya existe'' AS estado',
  'ALTER TABLE contactos ADD COLUMN estado_correo ENUM(''enviando'',''enviado'',''fallido'',''incierto'') NULL'
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.STATISTICS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'contactos' AND INDEX_NAME = 'uq_contactos_envio'),
  'SELECT ''contactos.uq_contactos_envio ya existe'' AS estado',
  'ALTER TABLE contactos ADD UNIQUE INDEX uq_contactos_envio (clave_envio)'
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'comunicados_ssu' AND COLUMN_NAME = 'clave_publicacion'),
  'SELECT ''comunicados_ssu.clave_publicacion ya existe'' AS estado',
  'ALTER TABLE comunicados_ssu ADD COLUMN clave_publicacion CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL'
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.STATISTICS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'comunicados_ssu' AND INDEX_NAME = 'uq_comunicados_publicacion'),
  'SELECT ''comunicados_ssu.uq_comunicados_publicacion ya existe'' AS estado',
  'ALTER TABLE comunicados_ssu ADD UNIQUE INDEX uq_comunicados_publicacion (clave_publicacion)'
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

-- Recuperación de documentos
CREATE TABLE IF NOT EXISTS recuperacion_documentos_ssu (
  trabajo_id INT NOT NULL,
  campo VARCHAR(48) NOT NULL,
  usuario_id INT NOT NULL,
  solicitud JSON NOT NULL,
  huella CHAR(64) NOT NULL,
  reserva CHAR(36) NOT NULL,
  revisar_en DATETIME NOT NULL,
  intentos INT UNSIGNED NOT NULL DEFAULT 0,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (trabajo_id, campo),
  INDEX ix_recuperacion_documentos (revisar_en)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Normalización de estudiantes. Respaldar y pausar las escrituras antes de importar.
-- Si hay diferencias, conservar los datos y resolverlas antes de activar el nuevo backend.
SELECT COUNT(CASE WHEN COLUMN_NAME = 'email' THEN 1 END),
       COUNT(CASE WHEN COLUMN_NAME = 'dni' THEN 1 END),
       COUNT(CASE WHEN COLUMN_NAME = 'celular' THEN 1 END)
INTO @ssu_email, @ssu_dni, @ssu_celular
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'estudiantes';

SET @ssu_unico = EXISTS (
  SELECT 1 FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'estudiantes' AND NON_UNIQUE = 0
  GROUP BY INDEX_NAME HAVING COUNT(*) = 1 AND MAX(COLUMN_NAME) = 'id_usuario'
);
SET @ssu_conflictos = NULL;
SET @ssu_ddl = CONCAT(
  'SELECT COUNT(*) INTO @ssu_conflictos FROM estudiantes e ',
  'LEFT JOIN usuario u ON u.id_usuario = e.id_usuario ',
  'WHERE u.id_usuario IS NULL ',
  'OR EXISTS (SELECT 1 FROM estudiantes otro WHERE otro.id_usuario = e.id_usuario AND otro.id_estudiante <> e.id_estudiante) ',
  IF(@ssu_email, 'OR NOT (CAST(e.email AS BINARY) <=> CAST(u.email AS BINARY)) ', ''),
  IF(@ssu_dni, 'OR NOT (CAST(e.dni AS BINARY) <=> CAST(u.dni AS BINARY)) ', ''),
  IF(@ssu_celular, 'OR NOT (CAST(e.celular AS BINARY) <=> CAST(u.whatsapp AS BINARY))', '')
);
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

SET @ssu_cambios = CONCAT_WS(', ',
  IF(@ssu_unico, NULL, 'ADD UNIQUE INDEX uq_estudiantes_usuario (id_usuario)'),
  IF(@ssu_email, 'DROP COLUMN email', NULL),
  IF(@ssu_dni, 'DROP COLUMN dni', NULL),
  IF(@ssu_celular, 'DROP COLUMN celular', NULL)
);
SET @ssu_ddl = CASE
  WHEN @ssu_conflictos IS NULL OR @ssu_conflictos <> 0 THEN
    'SELECT @ssu_conflictos AS perfiles_en_conflicto, ''BLOQUEADO. Revisar los perfiles antes de desplegar.'' AS estado'
  WHEN @ssu_cambios = '' THEN 'SELECT ''Estudiantes ya normalizados'' AS estado'
  ELSE CONCAT('ALTER TABLE estudiantes ', @ssu_cambios)
END;
PREPARE ssu_v2 FROM @ssu_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

-- Normalización de docentes. Respaldar y pausar las escrituras antes de importar.
-- Si hay diferencias, conservar los datos y resolverlas antes de activar el nuevo backend.
SELECT COUNT(CASE WHEN COLUMN_NAME = 'email' THEN 1 END),
       COUNT(CASE WHEN COLUMN_NAME = 'dni' THEN 1 END),
       COUNT(CASE WHEN COLUMN_NAME = 'celular' THEN 1 END)
INTO @doc_email, @doc_dni, @doc_celular
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'docentes';

SET @doc_unico = EXISTS (
  SELECT 1 FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'docentes' AND NON_UNIQUE = 0
  GROUP BY INDEX_NAME HAVING COUNT(*) = 1 AND MAX(COLUMN_NAME) = 'id_usuario'
);
-- Recuperar un DNI faltante solo para una cuenta docente con identidad coincidente.
-- Nunca reemplazar un DNI existente ni asignar uno que ya pertenece a otra cuenta.
SET @doc_ddl = IF(@doc_email AND @doc_dni AND @doc_celular,
  'UPDATE usuario u
   JOIN docentes d ON d.id_usuario = u.id_usuario
   JOIN roles r ON r.id_rol = u.rol_id AND r.nombre_rol = ''docente supervisor''
   LEFT JOIN usuario ocupado ON ocupado.dni = d.dni
   LEFT JOIN docentes otro ON otro.id_docente <> d.id_docente
     AND (otro.id_usuario = d.id_usuario OR otro.dni = d.dni)
   SET u.dni = d.dni
   WHERE u.dni IS NULL AND CHAR_LENGTH(d.dni) = 8 AND d.dni NOT REGEXP ''[^0-9]''
     AND ocupado.id_usuario IS NULL AND otro.id_docente IS NULL
     AND CAST(d.email AS BINARY) = CAST(u.email AS BINARY)
     AND CAST(d.celular AS BINARY) = CAST(u.whatsapp AS BINARY)',
  'SELECT ''No se requiere copiar el DNI'' AS estado'
);
PREPARE ssu_v2 FROM @doc_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

SET @doc_conflictos = NULL;
SET @doc_ddl = CONCAT(
  'SELECT COUNT(*) INTO @doc_conflictos FROM docentes e ',
  'LEFT JOIN usuario u ON u.id_usuario = e.id_usuario ',
  'WHERE u.id_usuario IS NULL ',
  'OR EXISTS (SELECT 1 FROM docentes otro WHERE otro.id_usuario = e.id_usuario AND otro.id_docente <> e.id_docente) ',
  IF(@doc_email, 'OR NOT (CAST(e.email AS BINARY) <=> CAST(u.email AS BINARY)) ', ''),
  IF(@doc_dni, 'OR NOT (CAST(e.dni AS BINARY) <=> CAST(u.dni AS BINARY)) ', ''),
  IF(@doc_celular, 'OR NOT (CAST(e.celular AS BINARY) <=> CAST(u.whatsapp AS BINARY))', '')
);
PREPARE ssu_v2 FROM @doc_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

SET @doc_cambios = CONCAT_WS(', ',
  IF(@doc_unico, NULL, 'ADD UNIQUE INDEX uq_docentes_usuario (id_usuario)'),
  IF(@doc_email, 'DROP COLUMN email', NULL),
  IF(@doc_dni, 'DROP COLUMN dni', NULL),
  IF(@doc_celular, 'DROP COLUMN celular', NULL)
);
SET @doc_ddl = CASE
  WHEN @doc_conflictos IS NULL OR @doc_conflictos <> 0 THEN
    'SELECT @doc_conflictos AS perfiles_en_conflicto, ''BLOQUEADO. Revisar los perfiles antes de desplegar.'' AS estado'
  WHEN @doc_cambios = '' THEN 'SELECT ''Docentes ya normalizados'' AS estado'
  ELSE CONCAT('ALTER TABLE docentes ', @doc_cambios)
END;
PREPARE ssu_v2 FROM @doc_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

-- Integrantes de grupo. Ampliación previa a la migración de los datos históricos.
SET @ig_cambios = CONCAT_WS(', ',
  IF(EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE()
     AND TABLE_NAME = 'integrantes_grupo' AND COLUMN_NAME = 'estudiante_id'),
     NULL, 'ADD COLUMN estudiante_id INT NULL AFTER trabajo_social_id'),
  IF(EXISTS (
  SELECT 1 FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'integrantes_grupo' AND NON_UNIQUE = 0
  GROUP BY INDEX_NAME HAVING COUNT(*) = 2
    AND GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX) = 'trabajo_social_id,estudiante_id'
), NULL,
     'ADD UNIQUE INDEX uq_integrantes_trabajo_estudiante (trabajo_social_id, estudiante_id)'),
  IF(EXISTS (
  SELECT 1 FROM information_schema.KEY_COLUMN_USAGE k
  JOIN information_schema.REFERENTIAL_CONSTRAINTS r
    ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME
    AND r.TABLE_NAME = k.TABLE_NAME
  WHERE k.TABLE_SCHEMA = DATABASE() AND k.TABLE_NAME = 'integrantes_grupo'
    AND k.COLUMN_NAME = 'estudiante_id' AND k.REFERENCED_TABLE_SCHEMA = DATABASE()
    AND k.REFERENCED_TABLE_NAME = 'estudiantes' AND k.REFERENCED_COLUMN_NAME = 'id_estudiante'
    AND r.DELETE_RULE IN ('RESTRICT', 'NO ACTION') AND r.UPDATE_RULE = 'CASCADE'
), NULL,
     'ADD CONSTRAINT fk_integrantes_estudiante FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id_estudiante) ON DELETE RESTRICT ON UPDATE CASCADE')
);
SET @ig_ddl = IF(@ig_cambios = '', 'SELECT ''Vínculo de integrantes ya creado'' AS estado',
                 CONCAT('ALTER TABLE integrantes_grupo ', @ig_cambios));
PREPARE ssu_v2 FROM @ig_ddl;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

-- Normalizar integrantes con la aplicacion detenida y un respaldo previo.
-- Solo vincular coincidencias completas. Resolver las incidencias antes de desplegar.
SET @ig_anteriores = (SELECT COUNT(*) FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'integrantes_grupo'
 AND COLUMN_NAME IN ('nombre_completo','dni','codigo','correo_institucional','facultad','programa_academico'));
DROP TEMPORARY TABLE IF EXISTS ssu_ig_revision;
CREATE TEMPORARY TABLE ssu_ig_revision (
 id_integrante INT PRIMARY KEY, trabajo_social_id INT NOT NULL, perfil INT NULL
);
SET @ig_sql = IF(@ig_anteriores = 6,
 'INSERT INTO ssu_ig_revision
 SELECT i.id_integrante, i.trabajo_social_id,
   IF(COUNT(e.id_estudiante)=1 AND COUNT(u.id_usuario)=1 AND COUNT(f.id_facultad)=1
      AND COUNT(p.id_programa)=1, MIN(e.id_estudiante), NULL)
 FROM integrantes_grupo i
 LEFT JOIN estudiantes e ON e.codigo=i.codigo AND e.nombre_estudiante=i.nombre_completo
   AND (i.estudiante_id IS NULL OR i.estudiante_id=e.id_estudiante)
 LEFT JOIN usuario u ON u.id_usuario=e.id_usuario AND u.rol_id=3
   AND u.email=i.correo_institucional AND u.dni=i.dni
 LEFT JOIN programas_academicos p ON p.id_programa=e.programa_academico_id
   AND p.nombre_programa=i.programa_academico
 LEFT JOIN facultades f ON f.id_facultad=p.id_facultad AND f.nombre_facultad=i.facultad
 GROUP BY i.id_integrante, i.trabajo_social_id',
 'SELECT 1');
PREPARE ssu_v2 FROM @ig_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

SELECT trabajo_social_id, GROUP_CONCAT(id_integrante) AS integrantes_por_revisar
FROM ssu_ig_revision GROUP BY trabajo_social_id, perfil
HAVING perfil IS NULL OR COUNT(*) > 1;
SET @ig_listos = (@ig_anteriores = 6
 AND (SELECT COUNT(*) FROM integrantes_grupo) =
     (SELECT COUNT(DISTINCT trabajo_social_id, perfil) FROM ssu_ig_revision));
UPDATE integrantes_grupo i JOIN ssu_ig_revision v ON v.id_integrante=i.id_integrante
SET i.estudiante_id=v.perfil WHERE @ig_listos AND i.estudiante_id IS NULL;
DROP TEMPORARY TABLE ssu_ig_revision;
SET @ig_sql = IF((@ig_listos OR @ig_anteriores=0)
 AND NOT EXISTS (SELECT 1 FROM integrantes_grupo WHERE estudiante_id IS NULL),
 IF(@ig_listos,
 'ALTER TABLE integrantes_grupo MODIFY estudiante_id INT NOT NULL,
 DROP COLUMN nombre_completo, DROP COLUMN dni, DROP COLUMN codigo,
 DROP COLUMN correo_institucional, DROP COLUMN facultad, DROP COLUMN programa_academico',
 IF(EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
 AND TABLE_NAME='integrantes_grupo' AND COLUMN_NAME='estudiante_id' AND IS_NULLABLE='YES'),
 'ALTER TABLE integrantes_grupo MODIFY estudiante_id INT NOT NULL','SELECT 1')),
 'SELECT ''DETENER DESPLIEGUE. Revisar integrantes y repetir la migracion'' AS estado');
PREPARE ssu_v2 FROM @ig_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

-- Programas academicos. Ejecutar con la aplicacion detenida.
-- No asociar cuentas por correo ni sobrescribir credenciales.
SET @pa_email = EXISTS (SELECT 1 FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='programas_academicos' AND COLUMN_NAME='email');
SET @pa_conflictos = NULL;
SET @pa_sql = IF(@pa_email,
 'SELECT COUNT(*) INTO @pa_conflictos FROM programas_academicos p
  LEFT JOIN usuario u ON u.id_usuario=p.usuario_id
  WHERE (p.usuario_id IS NOT NULL AND (u.id_usuario IS NULL OR u.rol_id<>4))
     OR (LENGTH(TRIM(p.email))>0 AND NOT (BINARY p.email <=> BINARY u.email))',
 'SET @pa_conflictos=0');
PREPARE ssu_v2 FROM @pa_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;
SET @pa_sql = IF(@pa_email AND @pa_conflictos=0,
 'ALTER TABLE programas_academicos DROP COLUMN email',
 IF(@pa_email,
 'SELECT ''DETENER DESPLIEGUE. Revisar cuenta de programa'' AS estado, p.id_programa, p.usuario_id
  FROM programas_academicos p LEFT JOIN usuario u ON u.id_usuario=p.usuario_id
  WHERE (p.usuario_id IS NOT NULL AND (u.id_usuario IS NULL OR u.rol_id<>4))
     OR (LENGTH(TRIM(p.email))>0 AND NOT (BINARY p.email <=> BINARY u.email))',
 'SELECT ''Correo de programas ya normalizado'' AS estado'));
PREPARE ssu_v2 FROM @pa_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

-- Facultad del estudiante a traves del programa. Ejecutar con la aplicacion detenida.
SET @ef_columna = EXISTS (SELECT 1 FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='estudiantes' AND COLUMN_NAME='facultad_id');
SET @ef_vinculos = (SELECT COUNT(*) FROM information_schema.KEY_COLUMN_USAGE
 WHERE TABLE_SCHEMA=DATABASE() AND REFERENCED_TABLE_SCHEMA=DATABASE() AND
 ((TABLE_NAME='estudiantes' AND COLUMN_NAME='programa_academico_id'
   AND REFERENCED_TABLE_NAME='programas_academicos' AND REFERENCED_COLUMN_NAME='id_programa')
 OR (TABLE_NAME='programas_academicos' AND COLUMN_NAME='id_facultad'
   AND REFERENCED_TABLE_NAME='facultades' AND REFERENCED_COLUMN_NAME='id_facultad')));
SET @ef_fk = (SELECT GROUP_CONCAT(CONCAT('DROP FOREIGN KEY `',REPLACE(CONSTRAINT_NAME,'`','``'),'`') SEPARATOR ', ')
 FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=DATABASE()
 AND TABLE_NAME='estudiantes' AND COLUMN_NAME='facultad_id' AND REFERENCED_TABLE_NAME='facultades');
SET @ef_conflictos = NULL;
SET @ef_origen = CONCAT(' FROM estudiantes e LEFT JOIN programas_academicos p ON p.id_programa=e.programa_academico_id
 LEFT JOIN facultades f ON f.id_facultad=p.id_facultad WHERE f.id_facultad IS NULL',
 IF(@ef_columna,' OR NOT (e.facultad_id <=> p.id_facultad)',''));
SET @ef_sql = CONCAT('SELECT COUNT(*) INTO @ef_conflictos', @ef_origen);
PREPARE ssu_v2 FROM @ef_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;
SET @ef_sql = CASE
 WHEN @ef_vinculos<>2 THEN 'SELECT ''DETENER DESPLIEGUE. Revisar claves de programa y facultad'' AS estado'
 WHEN @ef_conflictos>0 THEN CONCAT('SELECT ''DETENER DESPLIEGUE. Revisar facultad'' AS estado, e.id_estudiante',@ef_origen)
 WHEN @ef_columna AND @ef_conflictos=0 THEN CONCAT('ALTER TABLE estudiantes ',CONCAT_WS(', ',@ef_fk,'DROP COLUMN facultad_id'))
 ELSE 'SELECT ''Facultad de estudiantes ya normalizada'' AS estado' END;
PREPARE ssu_v2 FROM @ef_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

-- Facultad del docente a traves del programa. Ejecutar con la aplicacion detenida.
SET @df_columna = EXISTS (SELECT 1 FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='docentes' AND COLUMN_NAME='facultad_id');
SET @df_vinculos = (SELECT COUNT(*) FROM information_schema.KEY_COLUMN_USAGE
 WHERE TABLE_SCHEMA=DATABASE() AND REFERENCED_TABLE_SCHEMA=DATABASE() AND
 ((TABLE_NAME='docentes' AND COLUMN_NAME='programa_academico_id'
   AND REFERENCED_TABLE_NAME='programas_academicos' AND REFERENCED_COLUMN_NAME='id_programa')
 OR (TABLE_NAME='programas_academicos' AND COLUMN_NAME='id_facultad'
   AND REFERENCED_TABLE_NAME='facultades' AND REFERENCED_COLUMN_NAME='id_facultad')));
SET @df_fk = (SELECT GROUP_CONCAT(CONCAT('DROP FOREIGN KEY `',REPLACE(CONSTRAINT_NAME,'`','``'),'`') SEPARATOR ', ')
 FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=DATABASE()
 AND TABLE_NAME='docentes' AND COLUMN_NAME='facultad_id' AND REFERENCED_TABLE_NAME='facultades');
SET @df_conflictos = NULL;
SET @df_origen = CONCAT(' FROM docentes e LEFT JOIN programas_academicos p ON p.id_programa=e.programa_academico_id
 LEFT JOIN facultades f ON f.id_facultad=p.id_facultad WHERE (e.programa_academico_id IS NOT NULL AND f.id_facultad IS NULL)',
 IF(@df_columna,' OR NOT (e.facultad_id <=> p.id_facultad)',''));
SET @df_sql = CONCAT('SELECT COUNT(*) INTO @df_conflictos', @df_origen);
PREPARE ssu_v2 FROM @df_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;
SET @df_sql = CASE
 WHEN @df_vinculos<>2 THEN 'SELECT ''DETENER DESPLIEGUE. Revisar claves de programa y facultad'' AS estado'
 WHEN @df_conflictos>0 THEN CONCAT('SELECT ''DETENER DESPLIEGUE. Revisar facultad'' AS estado, e.id_docente',@df_origen)
 WHEN @df_columna AND @df_conflictos=0 THEN CONCAT('ALTER TABLE docentes ',CONCAT_WS(', ',@df_fk,'DROP COLUMN facultad_id'))
 ELSE 'SELECT ''Facultad de docentes ya normalizada'' AS estado' END;
PREPARE ssu_v2 FROM @df_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

-- Documentos de integrantes. Respaldar y detener las escrituras antes de migrar.
-- Esperar a que terminen las emisiones pendientes. No se eliminan PDF ni filas.
-- Comprobar las tres tablas antes de modificar ninguna. Permite reanudar tras un corte.
SET @pdf_pendientes = (SELECT COUNT(*) FROM recuperacion_documentos_ssu);
DROP TEMPORARY TABLE IF EXISTS ssu_pdf_revision;
CREATE TEMPORARY TABLE ssu_pdf_revision (
 tabla VARCHAR(48), documento INT, trabajo INT, perfil INT NULL,
 PRIMARY KEY (tabla, documento), KEY (tabla, trabajo, perfil)
);
SET @ca_codigo = EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
 AND TABLE_NAME='cartas_aceptacion' AND COLUMN_NAME='codigo_universitario');
SET @ca_id = EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
 AND TABLE_NAME='cartas_aceptacion' AND COLUMN_NAME='estudiante_id');
SET @pdf_sql = CONCAT(
 'INSERT INTO ssu_pdf_revision SELECT ''cartas_aceptacion'', d.id, d.trabajo_id,
  IF(COUNT(e.id_estudiante)=1, MIN(e.id_estudiante), NULL)
  FROM cartas_aceptacion d LEFT JOIN estudiantes e ON ',
 IF(@ca_codigo,CONCAT('BINARY e.codigo=BINARY d.codigo_universitario',
    IF(@ca_id,' AND (d.estudiante_id IS NULL OR d.estudiante_id=e.id_estudiante)','')),
    'e.id_estudiante=d.estudiante_id'),
 ' GROUP BY d.id, d.trabajo_id');
PREPARE ssu_v2 FROM @pdf_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;
SET @ct_codigo = EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
 AND TABLE_NAME='cartas_termino' AND COLUMN_NAME='codigo_universitario');
SET @ct_id = EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
 AND TABLE_NAME='cartas_termino' AND COLUMN_NAME='estudiante_id');
SET @pdf_sql = CONCAT(
 'INSERT INTO ssu_pdf_revision SELECT ''cartas_termino'', d.id, d.trabajo_id,
  IF(COUNT(e.id_estudiante)=1, MIN(e.id_estudiante), NULL)
  FROM cartas_termino d LEFT JOIN estudiantes e ON ',
 IF(@ct_codigo,CONCAT('BINARY e.codigo=BINARY d.codigo_universitario',
    IF(@ct_id,' AND (d.estudiante_id IS NULL OR d.estudiante_id=e.id_estudiante)','')),
    'e.id_estudiante=d.estudiante_id'),
 ' GROUP BY d.id, d.trabajo_id');
PREPARE ssu_v2 FROM @pdf_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;
SET @cfm_codigo = EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
 AND TABLE_NAME='certificados_final_miembros' AND COLUMN_NAME='codigo_universitario');
SET @cfm_id = EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
 AND TABLE_NAME='certificados_final_miembros' AND COLUMN_NAME='estudiante_id');
SET @pdf_sql = CONCAT(
 'INSERT INTO ssu_pdf_revision SELECT ''certificados_final_miembros'', d.id, d.trabajo_id,
  IF(COUNT(e.id_estudiante)=1, MIN(e.id_estudiante), NULL)
  FROM certificados_final_miembros d LEFT JOIN estudiantes e ON ',
 IF(@cfm_codigo,CONCAT('BINARY e.codigo=BINARY d.codigo_universitario',
    IF(@cfm_id,' AND (d.estudiante_id IS NULL OR d.estudiante_id=e.id_estudiante)','')),
    'e.id_estudiante=d.estudiante_id'),
 ' GROUP BY d.id, d.trabajo_id');
PREPARE ssu_v2 FROM @pdf_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

SELECT tabla, trabajo, GROUP_CONCAT(documento) AS documentos_por_revisar
FROM ssu_pdf_revision GROUP BY tabla, trabajo, perfil
HAVING perfil IS NULL OR COUNT(*)>1;
SELECT COUNT(*), COUNT(DISTINCT tabla, trabajo, perfil) INTO @pdf_total, @pdf_unicos FROM ssu_pdf_revision;
SET @pdf_ok = (@pdf_pendientes=0 AND @pdf_total=@pdf_unicos AND @pdf_total =
 ((SELECT COUNT(*) FROM cartas_aceptacion)+(SELECT COUNT(*) FROM cartas_termino)+(SELECT COUNT(*) FROM certificados_final_miembros)));
SELECT IF(@pdf_ok,'OK','DETENER DESPLIEGUE. Revisar emisiones, perfiles y documentos duplicados') AS revision_pdf,
 @pdf_pendientes AS emisiones_pendientes;

-- cartas_aceptacion
SET @pdf_sql = IF(@pdf_ok AND @ca_codigo AND NOT @ca_id,
 'ALTER TABLE cartas_aceptacion ADD COLUMN estudiante_id INT NULL AFTER trabajo_id','SELECT 1');
PREPARE ssu_v2 FROM @pdf_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;
SET @pdf_sql = IF(@pdf_ok AND @ca_codigo,
 'UPDATE cartas_aceptacion d JOIN ssu_pdf_revision v ON v.tabla=''cartas_aceptacion'' AND v.documento=d.id
  SET d.estudiante_id=v.perfil WHERE d.estudiante_id IS NULL','SELECT 1');
PREPARE ssu_v2 FROM @pdf_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;
SET @pdf_sql = IF(@pdf_ok AND @ca_codigo,
 'ALTER TABLE cartas_aceptacion MODIFY estudiante_id INT NOT NULL,
  ADD UNIQUE INDEX uq_ca_trabajo_estudiante (trabajo_id,estudiante_id),
  ADD CONSTRAINT fk_ca_estudiante FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id_estudiante)
  ON DELETE RESTRICT ON UPDATE CASCADE, DROP COLUMN codigo_universitario','SELECT 1');
PREPARE ssu_v2 FROM @pdf_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

-- cartas_termino
SET @pdf_sql = IF(@pdf_ok AND @ct_codigo AND NOT @ct_id,
 'ALTER TABLE cartas_termino ADD COLUMN estudiante_id INT NULL AFTER trabajo_id','SELECT 1');
PREPARE ssu_v2 FROM @pdf_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;
SET @pdf_sql = IF(@pdf_ok AND @ct_codigo,
 'UPDATE cartas_termino d JOIN ssu_pdf_revision v ON v.tabla=''cartas_termino'' AND v.documento=d.id
  SET d.estudiante_id=v.perfil WHERE d.estudiante_id IS NULL','SELECT 1');
PREPARE ssu_v2 FROM @pdf_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;
SET @pdf_sql = IF(@pdf_ok AND @ct_codigo,
 'ALTER TABLE cartas_termino MODIFY estudiante_id INT NOT NULL,
  ADD UNIQUE INDEX uq_ct_trabajo_estudiante (trabajo_id,estudiante_id),
  ADD CONSTRAINT fk_ct_estudiante FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id_estudiante)
  ON DELETE RESTRICT ON UPDATE CASCADE, DROP COLUMN codigo_universitario','SELECT 1');
PREPARE ssu_v2 FROM @pdf_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

-- certificados_final_miembros
SET @pdf_sql = IF(@pdf_ok AND @cfm_codigo AND NOT @cfm_id,
 'ALTER TABLE certificados_final_miembros ADD COLUMN estudiante_id INT NULL AFTER trabajo_id','SELECT 1');
PREPARE ssu_v2 FROM @pdf_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;
SET @pdf_sql = IF(@pdf_ok AND @cfm_codigo,
 'UPDATE certificados_final_miembros d JOIN ssu_pdf_revision v ON v.tabla=''certificados_final_miembros'' AND v.documento=d.id
  SET d.estudiante_id=v.perfil WHERE d.estudiante_id IS NULL','SELECT 1');
PREPARE ssu_v2 FROM @pdf_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;
SET @pdf_sql = IF(@pdf_ok AND @cfm_codigo,
 'ALTER TABLE certificados_final_miembros MODIFY estudiante_id INT NOT NULL,
  ADD UNIQUE INDEX uq_cfm_trabajo_estudiante (trabajo_id,estudiante_id),
  ADD CONSTRAINT fk_cfm_estudiante FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id_estudiante)
  ON DELETE RESTRICT ON UPDATE CASCADE, DROP COLUMN codigo_universitario','SELECT 1');
PREPARE ssu_v2 FROM @pdf_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;
DROP TEMPORARY TABLE ssu_pdf_revision;

-- Autorizaciones de dos meses. MySQL 8.0.13+ con escrituras detenidas y respaldo previo.
CREATE TABLE IF NOT EXISTS autorizaciones_dos_meses_detalle (
  id INT AUTO_INCREMENT PRIMARY KEY,
  autorizacion_id INT NOT NULL,
  estudiante_id INT NOT NULL,
  rol ENUM('responsable','integrante') NOT NULL,
  cursos_culminados BOOLEAN NOT NULL,
  solo_ssu_pendiente BOOLEAN NOT NULL,
  UNIQUE KEY uq_dos_meses_estudiante (autorizacion_id, estudiante_id),
  UNIQUE KEY uq_dos_meses_responsable ((CASE WHEN rol='responsable' THEN autorizacion_id END)),
  CONSTRAINT fk_dos_meses_detalle_aut FOREIGN KEY (autorizacion_id) REFERENCES autorizaciones_dos_meses(id) ON DELETE RESTRICT,
  CONSTRAINT fk_dos_meses_detalle_est FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id_estudiante) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Resolver el responsable original por usuario, incluso si la composicion cambio.
SET @am_campos = (SELECT COUNT(*) FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='autorizaciones_dos_meses'
 AND COLUMN_NAME IN ('evaluados','usuario_id','cursos_culminados','solo_ssu_pendiente'));
DROP TEMPORARY TABLE IF EXISTS ssu_am_origen;
CREATE TEMPORARY TABLE ssu_am_origen (
 id INT PRIMARY KEY, usuario_id INT, evaluados JSON, requisitos BOOLEAN
);
SET @am_sql = IF(@am_campos=4,
 'INSERT INTO ssu_am_origen SELECT id, usuario_id, evaluados, cursos_culminados=1 AND solo_ssu_pendiente=1 FROM autorizaciones_dos_meses',
 'SELECT 1');
PREPARE ssu_v2 FROM @am_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;

DROP TEMPORARY TABLE IF EXISTS ssu_am_personas;
CREATE TEMPORARY TABLE ssu_am_personas AS
 SELECT o.id AS autorizacion_id, e.id_estudiante AS estudiante_id,
   IF(e.id_usuario=o.usuario_id,'responsable','integrante') AS rol,
   (JSON_TYPE(o.evaluados)='ARRAY' AND o.requisitos=1 AND e.id_estudiante IS NOT NULL
    AND BINARY e.nombre_estudiante=BINARY j.nombre
    AND JSON_EXTRACT(o.evaluados,CONCAT('$[',j.pos-1,'].cursos_culminados'))=CAST('true' AS JSON)
    AND JSON_EXTRACT(o.evaluados,CONCAT('$[',j.pos-1,'].solo_ssu_pendiente'))=CAST('true' AS JSON)
   ) AS valido
 FROM ssu_am_origen o
 LEFT JOIN JSON_TABLE(o.evaluados, '$[*]' COLUMNS (
   pos FOR ORDINALITY, codigo VARCHAR(255) PATH '$.codigo', nombre TEXT PATH '$.nombre'
 )) j ON TRUE
 LEFT JOIN estudiantes e ON BINARY e.codigo=BINARY j.codigo;

DROP TEMPORARY TABLE IF EXISTS ssu_am_conflictos;
CREATE TEMPORARY TABLE ssu_am_conflictos (id INT, motivo VARCHAR(120));
INSERT INTO ssu_am_conflictos
 SELECT autorizacion_id,'Revisar identidad, responsable, datos repetidos o requisitos'
 FROM ssu_am_personas GROUP BY autorizacion_id
 HAVING COUNT(*)<>COUNT(DISTINCT estudiante_id) OR SUM(rol='responsable')<>1 OR MIN(IFNULL(valido,0))<>1;
INSERT INTO ssu_am_conflictos
 SELECT MIN(id),'Varias autorizaciones vigentes para el mismo trabajo'
 FROM autorizaciones_dos_meses WHERE vigente=1 GROUP BY trabajo_social_id HAVING COUNT(*)>1;
INSERT INTO ssu_am_conflictos
 SELECT d.autorizacion_id,'El detalle existente no coincide con el registro original'
 FROM autorizaciones_dos_meses_detalle d LEFT JOIN ssu_am_personas p
 ON p.autorizacion_id=d.autorizacion_id AND p.estudiante_id=d.estudiante_id AND BINARY p.rol=BINARY d.rol
 WHERE @am_campos=4 AND (p.estudiante_id IS NULL OR d.cursos_culminados<>1 OR d.solo_ssu_pendiente<>1);
-- Solo los registros vigentes deben coincidir con el grupo actual.
INSERT INTO ssu_am_conflictos
 SELECT DISTINCT a.id,'Participantes vigentes diferentes del expediente'
 FROM autorizaciones_dos_meses a
 JOIN trabajo_social_seleccionado t ON t.id=a.trabajo_social_id
 JOIN ssu_am_personas p ON p.autorizacion_id=a.id
 LEFT JOIN estudiantes e ON e.id_estudiante=p.estudiante_id
 LEFT JOIN integrantes_grupo i ON i.trabajo_social_id=t.id AND i.estudiante_id=p.estudiante_id
 WHERE a.vigente=1 AND ((p.rol='responsable' AND e.id_usuario<>t.usuario_id)
 OR (p.rol='integrante' AND i.id_integrante IS NULL));
INSERT INTO ssu_am_conflictos
 SELECT a.id,'Cantidad de participantes o modalidad incompatible'
 FROM autorizaciones_dos_meses a
 JOIN trabajo_social_seleccionado t ON t.id=a.trabajo_social_id
 JOIN ssu_am_origen o ON o.id=a.id
 WHERE a.vigente=1 AND (JSON_LENGTH(o.evaluados)<>1+(SELECT COUNT(*) FROM integrantes_grupo i WHERE i.trabajo_social_id=t.id)
 OR (t.tipo_servicio_social='grupal')<>(JSON_LENGTH(o.evaluados)>1));

SELECT id, motivo FROM ssu_am_conflictos;
SET @am_ok = (@am_campos IN (0,4) AND NOT EXISTS (SELECT 1 FROM ssu_am_conflictos)
 AND (@am_campos=0 OR (SELECT COUNT(*) FROM ssu_am_origen)=(SELECT COUNT(*) FROM autorizaciones_dos_meses)));
INSERT INTO autorizaciones_dos_meses_detalle (autorizacion_id,estudiante_id,rol,cursos_culminados,solo_ssu_pendiente)
 SELECT p.autorizacion_id,p.estudiante_id,p.rol,1,1
 FROM ssu_am_personas p
 LEFT JOIN autorizaciones_dos_meses_detalle d ON d.autorizacion_id=p.autorizacion_id AND d.estudiante_id=p.estudiante_id
 WHERE @am_ok AND @am_campos=4 AND d.id IS NULL;
SET @am_ok = @am_ok AND (@am_campos=0 OR
 (SELECT COUNT(*) FROM ssu_am_personas)=(SELECT COUNT(*) FROM autorizaciones_dos_meses_detalle));
SET @am_fk = (SELECT GROUP_CONCAT(CONCAT('DROP FOREIGN KEY `',REPLACE(CONSTRAINT_NAME,'`','``'),'`') SEPARATOR ', ')
 FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=DATABASE()
 AND TABLE_NAME='autorizaciones_dos_meses' AND COLUMN_NAME='usuario_id' AND REFERENCED_TABLE_NAME='usuario');
SET @am_cambios = CONCAT_WS(', ',
 IF(@am_campos=4,@am_fk,NULL),
 IF(@am_campos=4,'DROP COLUMN usuario_id, DROP COLUMN evaluados, DROP COLUMN cursos_culminados, DROP COLUMN solo_ssu_pendiente',NULL),
 IF(EXISTS (SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE()
 AND TABLE_NAME='autorizaciones_dos_meses' AND INDEX_NAME='uq_dos_meses_vigente' AND NON_UNIQUE=0),NULL,
 'ADD UNIQUE INDEX uq_dos_meses_vigente ((CASE WHEN vigente=1 THEN trabajo_social_id END))'));
SET @am_sql = CASE
 WHEN NOT @am_ok THEN 'SELECT ''DETENER DESPLIEGUE. Revisar autorizaciones de dos meses'' AS estado'
 WHEN @am_cambios='' THEN 'SELECT 1'
 ELSE CONCAT('ALTER TABLE autorizaciones_dos_meses ',@am_cambios) END;
PREPARE ssu_v2 FROM @am_sql;
EXECUTE ssu_v2;
DEALLOCATE PREPARE ssu_v2;
DROP TEMPORARY TABLE ssu_am_conflictos, ssu_am_personas, ssu_am_origen;

-- Limpieza de relaciones V2. Ejecutar con las escrituras detenidas.
-- Solo se consideran claves simples dentro de la base seleccionada.
SET @ssu_gc = @@SESSION.group_concat_max_len;
SET SESSION group_concat_max_len = 1048576;

SELECT GROUP_CONCAT(CONCAT('DROP FOREIGN KEY `', REPLACE(nombre, '`', '``'), '`')
                    ORDER BY nombre SEPARATOR ', ') INTO @ssu_bajas
FROM (
  SELECT k.CONSTRAINT_NAME AS nombre,
         ROW_NUMBER() OVER (ORDER BY LENGTH(k.CONSTRAINT_NAME), k.CONSTRAINT_NAME) AS posicion
  FROM information_schema.KEY_COLUMN_USAGE k
  JOIN information_schema.REFERENTIAL_CONSTRAINTS r
    ON r.CONSTRAINT_SCHEMA=k.CONSTRAINT_SCHEMA AND r.TABLE_NAME=k.TABLE_NAME
    AND r.CONSTRAINT_NAME=k.CONSTRAINT_NAME
  WHERE k.TABLE_SCHEMA=DATABASE() AND k.TABLE_NAME='usuario' AND k.COLUMN_NAME='rol_id'
    AND k.REFERENCED_TABLE_SCHEMA=DATABASE() AND k.REFERENCED_TABLE_NAME='roles'
    AND k.REFERENCED_COLUMN_NAME='id_rol'
    AND r.DELETE_RULE='CASCADE' AND r.UPDATE_RULE='CASCADE'
    AND NOT EXISTS (SELECT 1 FROM information_schema.KEY_COLUMN_USAGE x
      WHERE x.CONSTRAINT_SCHEMA=k.CONSTRAINT_SCHEMA AND x.TABLE_NAME=k.TABLE_NAME
        AND x.CONSTRAINT_NAME=k.CONSTRAINT_NAME AND x.ORDINAL_POSITION>1)
) claves WHERE posicion>1;
SET SESSION group_concat_max_len = @ssu_gc;
SET @ssu_ddl = IFNULL(CONCAT('ALTER TABLE usuario ', @ssu_bajas), 'SELECT 1');
PREPARE ssu_limpieza FROM @ssu_ddl;
EXECUTE ssu_limpieza;
DEALLOCATE PREPARE ssu_limpieza;

-- Docentes: solo resolver el par conocido. Conservar ON DELETE NO ACTION
-- y ON UPDATE CASCADE para exigir la baja explicita del perfil.
SELECT IF(COUNT(*)=2 AND SUM(r.DELETE_RULE='NO ACTION' AND r.UPDATE_RULE='CASCADE')=1,
  MAX(IF(r.DELETE_RULE='CASCADE' AND r.UPDATE_RULE='NO ACTION', k.CONSTRAINT_NAME, NULL)), NULL)
INTO @ssu_fk_docente
FROM information_schema.KEY_COLUMN_USAGE k
JOIN information_schema.REFERENTIAL_CONSTRAINTS r
  ON r.CONSTRAINT_SCHEMA=k.CONSTRAINT_SCHEMA AND r.TABLE_NAME=k.TABLE_NAME
  AND r.CONSTRAINT_NAME=k.CONSTRAINT_NAME
WHERE k.TABLE_SCHEMA=DATABASE() AND k.TABLE_NAME='docentes' AND k.COLUMN_NAME='id_usuario'
  AND k.REFERENCED_TABLE_SCHEMA=DATABASE() AND k.REFERENCED_TABLE_NAME='usuario'
  AND k.REFERENCED_COLUMN_NAME='id_usuario'
  AND NOT EXISTS (SELECT 1 FROM information_schema.KEY_COLUMN_USAGE x
    WHERE x.CONSTRAINT_SCHEMA=k.CONSTRAINT_SCHEMA AND x.TABLE_NAME=k.TABLE_NAME
      AND x.CONSTRAINT_NAME=k.CONSTRAINT_NAME AND x.ORDINAL_POSITION>1);
SET @ssu_ddl = IFNULL(CONCAT('ALTER TABLE docentes DROP FOREIGN KEY `',
  REPLACE(@ssu_fk_docente, '`', '``'), '`'), 'SELECT 1');
PREPARE ssu_limpieza FROM @ssu_ddl;
EXECUTE ssu_limpieza;
DEALLOCATE PREPARE ssu_limpieza;

-- No reasignar estados historicos desconocidos ni recortar otros valores.
SET @ssu_ddl = IF(EXISTS (SELECT 1 FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='estudiantes' AND COLUMN_NAME='estado'
    AND BINARY COLUMN_TYPE='enum(''ATENDIDO'',''NO_ATENDIDO'')' AND IS_NULLABLE='YES')
  AND NOT EXISTS (SELECT 1 FROM estudiantes WHERE estado IS NULL OR estado=''),
  'ALTER TABLE estudiantes MODIFY estado ENUM(''ATENDIDO'',''NO_ATENDIDO'') NOT NULL DEFAULT ''NO_ATENDIDO''',
  'SELECT 1');
PREPARE ssu_limpieza FROM @ssu_ddl;
EXECUTE ssu_limpieza;
DEALLOCATE PREPARE ssu_limpieza;
SELECT IF(EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
  AND TABLE_NAME='estudiantes' AND COLUMN_NAME='estado' AND IS_NULLABLE='NO'
  AND COLUMN_DEFAULT='NO_ATENDIDO' AND BINARY COLUMN_TYPE='enum(''ATENDIDO'',''NO_ATENDIDO'')'),
  'OK', 'REVISAR estados nulos o definicion de estudiantes.estado') AS estado_estudiantes;
-- No borrar notificacion en produccion sin revisar sus datos y dependencias.
-- Fin limpieza de relaciones V2.

-- Progreso de las guías por usuario y versión. Los pasos comienzan en 1.
CREATE TABLE IF NOT EXISTS usuario_onboarding (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id INT NOT NULL,
  guia VARCHAR(100) NOT NULL,
  version SMALLINT UNSIGNED NOT NULL,
  paso_actual SMALLINT UNSIGNED NOT NULL,
  estado ENUM('en_progreso','completado','omitido') NOT NULL,
  revision INT UNSIGNED NOT NULL DEFAULT 1,
  fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_onboarding_usuario_guia_version (usuario_id, guia, version),
  CONSTRAINT fk_onboarding_usuario FOREIGN KEY (usuario_id) REFERENCES usuario(id_usuario)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT ck_onboarding_progreso CHECK (version > 0 AND paso_actual > 0 AND revision > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Progreso de las guías por usuario y versión. Los pasos comienzan en 1.
CREATE TABLE IF NOT EXISTS usuario_onboarding (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id INT NOT NULL,
  guia VARCHAR(100) NOT NULL,
  version SMALLINT UNSIGNED NOT NULL,
  paso_actual SMALLINT UNSIGNED NOT NULL,
  estado ENUM('en_progreso','completado','omitido') NOT NULL,
  revision INT UNSIGNED NOT NULL DEFAULT 1,
  fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_onboarding_usuario_guia_version (usuario_id, guia, version),
  CONSTRAINT fk_onboarding_usuario FOREIGN KEY (usuario_id) REFERENCES usuario(id_usuario)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT ck_onboarding_progreso CHECK (version > 0 AND paso_actual > 0 AND revision > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Verificación final. Cada objeto debe figurar como OK.
SELECT 'usuario_onboarding' AS objeto, IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
   AND TABLE_NAME='usuario_onboarding' AND COLUMN_NAME IN
   ('id','usuario_id','guia','version','paso_actual','estado','revision','fecha'))=8
  AND EXISTS (SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE()
    AND TABLE_NAME='usuario_onboarding' AND INDEX_NAME='uq_onboarding_usuario_guia_version' AND NON_UNIQUE=0)
  AND EXISTS (SELECT 1 FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=DATABASE()
    AND TABLE_NAME='usuario_onboarding' AND COLUMN_NAME='usuario_id' AND REFERENCED_TABLE_NAME='usuario'
    AND REFERENCED_COLUMN_NAME='id_usuario'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'usuario_onboarding' AS objeto, IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
   AND TABLE_NAME='usuario_onboarding' AND COLUMN_NAME IN
   ('id','usuario_id','guia','version','paso_actual','estado','revision','fecha'))=8
  AND EXISTS (SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE()
    AND TABLE_NAME='usuario_onboarding' AND INDEX_NAME='uq_onboarding_usuario_guia_version' AND NON_UNIQUE=0)
  AND EXISTS (SELECT 1 FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=DATABASE()
    AND TABLE_NAME='usuario_onboarding' AND COLUMN_NAME='usuario_id' AND REFERENCED_TABLE_NAME='usuario'
    AND REFERENCED_COLUMN_NAME='id_usuario'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'evaluaciones de dos meses' AS objeto, IF(@am_ok AND NOT EXISTS (
 SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='autorizaciones_dos_meses'
 AND COLUMN_NAME IN ('evaluados','usuario_id','cursos_culminados','solo_ssu_pendiente'))
 AND EXISTS (SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE()
 AND TABLE_NAME='autorizaciones_dos_meses' AND INDEX_NAME='uq_dos_meses_vigente' AND NON_UNIQUE=0)
 AND EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE()
 AND TABLE_NAME='autorizaciones_dos_meses_detalle'), 'OK','REVISAR') AS estado
UNION ALL
SELECT 'documentos de integrantes' AS objeto, IF(@pdf_ok AND
 (SELECT COUNT(DISTINCT c.TABLE_NAME) FROM information_schema.COLUMNS c
 JOIN information_schema.KEY_COLUMN_USAGE k ON k.TABLE_SCHEMA=c.TABLE_SCHEMA AND k.TABLE_NAME=c.TABLE_NAME
  AND k.COLUMN_NAME=c.COLUMN_NAME AND k.REFERENCED_TABLE_NAME='estudiantes' AND k.REFERENCED_COLUMN_NAME='id_estudiante'
 JOIN (SELECT TABLE_NAME,INDEX_NAME FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA=DATABASE() AND NON_UNIQUE=0 GROUP BY TABLE_NAME,INDEX_NAME
  HAVING GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX)='trabajo_id,estudiante_id') u ON u.TABLE_NAME=c.TABLE_NAME
 WHERE c.TABLE_SCHEMA=DATABASE() AND c.TABLE_NAME IN ('cartas_aceptacion','cartas_termino','certificados_final_miembros')
 AND c.COLUMN_NAME='estudiante_id' AND c.IS_NULLABLE='NO')=3
 AND NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
 AND TABLE_NAME IN ('cartas_aceptacion','cartas_termino','certificados_final_miembros') AND COLUMN_NAME='codigo_universitario'),
 'OK','REVISAR') AS estado
UNION ALL
SELECT 'docentes.facultad via programa' AS objeto, IF(@df_conflictos=0 AND @df_vinculos=2 AND NOT EXISTS (
 SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
 AND TABLE_NAME='docentes' AND COLUMN_NAME='facultad_id'
), 'OK', 'REVISAR') AS estado
UNION ALL
SELECT 'estudiantes.facultad via programa' AS objeto, IF(@ef_conflictos=0 AND @ef_vinculos=2 AND NOT EXISTS (
 SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
 AND TABLE_NAME='estudiantes' AND COLUMN_NAME='facultad_id'
), 'OK', 'REVISAR') AS estado
UNION ALL
SELECT 'programas_academicos normalizados' AS objeto, IF(NOT EXISTS (
 SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
 AND TABLE_NAME='programas_academicos' AND COLUMN_NAME='email'
), 'OK', 'REVISAR') AS estado
UNION ALL
SELECT 'integrantes_grupo.estudiante_id' AS objeto, IF(EXISTS (
  SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='integrantes_grupo'
    AND COLUMN_NAME='estudiante_id' AND IS_NULLABLE='NO'
) AND NOT EXISTS (
  SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='integrantes_grupo'
    AND COLUMN_NAME IN ('nombre_completo','dni','codigo','correo_institucional','facultad','programa_academico')
) AND EXISTS (
  SELECT 1 FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'integrantes_grupo' AND NON_UNIQUE = 0
  GROUP BY INDEX_NAME HAVING COUNT(*) = 2
    AND GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX) = 'trabajo_social_id,estudiante_id'
) AND EXISTS (
  SELECT 1 FROM information_schema.KEY_COLUMN_USAGE k
  JOIN information_schema.REFERENTIAL_CONSTRAINTS r
    ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME
    AND r.TABLE_NAME = k.TABLE_NAME
  WHERE k.TABLE_SCHEMA = DATABASE() AND k.TABLE_NAME = 'integrantes_grupo'
    AND k.COLUMN_NAME = 'estudiante_id' AND k.REFERENCED_TABLE_SCHEMA = DATABASE()
    AND k.REFERENCED_TABLE_NAME = 'estudiantes' AND k.REFERENCED_COLUMN_NAME = 'id_estudiante'
    AND r.DELETE_RULE IN ('RESTRICT', 'NO ACTION') AND r.UPDATE_RULE = 'CASCADE'
), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'docentes normalizados' AS objeto, IF(@doc_conflictos = 0 AND NOT EXISTS (
  SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'docentes' AND COLUMN_NAME IN ('email', 'dni', 'celular')
) AND EXISTS (
  SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'docentes' AND NON_UNIQUE = 0
  GROUP BY INDEX_NAME HAVING COUNT(*) = 1 AND MAX(COLUMN_NAME) = 'id_usuario'
), 'OK', 'BLOQUEADO') AS estado
UNION ALL
SELECT 'estudiantes normalizados' AS objeto, IF(@ssu_conflictos = 0 AND NOT EXISTS (
  SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'estudiantes' AND COLUMN_NAME IN ('email', 'dni', 'celular')
) AND EXISTS (
  SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'estudiantes' AND NON_UNIQUE = 0
  GROUP BY INDEX_NAME HAVING COUNT(*) = 1 AND MAX(COLUMN_NAME) = 'id_usuario'
), 'OK', 'BLOQUEADO') AS estado
UNION ALL
SELECT 'labores_programas' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'labores_programas'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'registros_excepcionales' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'registros_excepcionales'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'borradores_plan' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'borradores_plan'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'autorizaciones_dos_meses' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'autorizaciones_dos_meses'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'habilitaciones_evidencias' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'habilitaciones_evidencias'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'procedimientos_ssu' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'procedimientos_ssu'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'periodos_academicos' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'periodos_academicos'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'envios_correo_ssu' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'envios_correo_ssu'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'notificaciones_ssu' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notificaciones_ssu'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'comunicados_ssu' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'comunicados_ssu'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'recuperacion_documentos_ssu' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'recuperacion_documentos_ssu'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'labores_sociales.min_integrantes' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'labores_sociales' AND COLUMN_NAME = 'min_integrantes'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'labores_sociales.max_integrantes' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'labores_sociales' AND COLUMN_NAME = 'max_integrantes'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'labores_sociales.tipo_pertinencia' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'labores_sociales' AND COLUMN_NAME = 'tipo_pertinencia'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'cronograma_actividades.horas' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'cronograma_actividades' AND COLUMN_NAME = 'horas'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'system_config.dias_anticipacion' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'system_config' AND COLUMN_NAME = 'dias_anticipacion'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'system_config.dias_entrega' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'system_config' AND COLUMN_NAME = 'dias_entrega'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'system_config.dias_correccion' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'system_config' AND COLUMN_NAME = 'dias_correccion'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'cronograma_actividades.plazos_evidencia' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'cronograma_actividades' AND COLUMN_NAME = 'plazos_evidencia'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'cronograma_actividades.uq_cronograma_trabajo_actividad' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.STATISTICS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'cronograma_actividades' AND INDEX_NAME = 'uq_cronograma_trabajo_actividad'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'trabajo_social_seleccionado.anulado_en' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'trabajo_social_seleccionado' AND COLUMN_NAME = 'anulado_en'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'trabajo_social_seleccionado.periodo_academico_id' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'trabajo_social_seleccionado' AND COLUMN_NAME = 'periodo_academico_id'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'trabajo_social_seleccionado.idx_trabajo_periodo' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.STATISTICS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'trabajo_social_seleccionado' AND INDEX_NAME = 'idx_trabajo_periodo'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'trabajo_social_seleccionado.fk_trabajo_periodo' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.TABLE_CONSTRAINTS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'trabajo_social_seleccionado' AND CONSTRAINT_NAME = 'fk_trabajo_periodo'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'system_config.dias_sin_avance' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'system_config' AND COLUMN_NAME = 'dias_sin_avance'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'trabajo_social_seleccionado.ultimo_avance' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'trabajo_social_seleccionado' AND COLUMN_NAME = 'ultimo_avance'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'contactos.clave_envio' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'contactos' AND COLUMN_NAME = 'clave_envio'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'contactos.estado_correo' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'contactos' AND COLUMN_NAME = 'estado_correo'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'contactos.uq_contactos_envio' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.STATISTICS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'contactos' AND INDEX_NAME = 'uq_contactos_envio'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'comunicados_ssu.clave_publicacion' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'comunicados_ssu' AND COLUMN_NAME = 'clave_publicacion'), 'OK', 'FALTA') AS estado
UNION ALL
SELECT 'comunicados_ssu.uq_comunicados_publicacion' AS objeto, IF(EXISTS (SELECT 1 FROM information_schema.STATISTICS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'comunicados_ssu' AND INDEX_NAME = 'uq_comunicados_publicacion'), 'OK', 'FALTA') AS estado;


-- INICIO MIGRACION FOTOS SSU | MySQL 8.0.16+
-- Respaldar BD y uploads/evidencias. Detener las escrituras hasta terminar ambas fases.
-- Si el resto de V2 ya está aplicado, ejecutar solo desde esta marca.
-- FASE 1: copiar y verificar. Ejecutar con parada ante errores.
CREATE TABLE IF NOT EXISTS evidencias_actividades (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  actividad_id INT NOT NULL,
  posicion TINYINT UNSIGNED NOT NULL,
  archivo VARCHAR(255) NOT NULL UNIQUE,
  UNIQUE KEY uq_foto_actividad (actividad_id, posicion),
  CONSTRAINT chk_foto_ssu_1_3 CHECK (posicion IN (1, 2, 3)),
  CONSTRAINT fk_foto_actividad FOREIGN KEY (actividad_id) REFERENCES cronograma_actividades(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Compatibilidad con el esquema intermedio que solo admitía las posiciones 2 y 3.
SET @ssu_ddl = IF(EXISTS (
  SELECT 1 FROM information_schema.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'evidencias_actividades'
    AND CONSTRAINT_NAME = 'chk_posicion_foto' AND CONSTRAINT_TYPE = 'CHECK'
), 'ALTER TABLE evidencias_actividades DROP CHECK chk_posicion_foto, ADD CONSTRAINT chk_foto_ssu_1_3 CHECK (posicion IN (1,2,3))', 'SELECT 1');
PREPARE ssu_fotos FROM @ssu_ddl;
EXECUTE ssu_fotos;
DEALLOCATE PREPARE ssu_fotos;

DROP PROCEDURE IF EXISTS ssu_migrar_fotos_v2;
DELIMITER $$
CREATE PROCEDURE ssu_migrar_fotos_v2(IN retirar BOOLEAN)
migracion: BEGIN
  DECLARE originales BIGINT DEFAULT 0;
  DECLARE verificadas BIGINT DEFAULT 0;
  DECLARE sin_primera BIGINT DEFAULT 0;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;
  IF NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'cronograma_actividades' AND COLUMN_NAME = 'evidencia') THEN
    SELECT 'Columna antigua ausente' AS estado;
    LEAVE migracion;
  END IF;

  START TRANSACTION;
  SELECT COUNT(*) INTO originales FROM cronograma_actividades
    WHERE NULLIF(TRIM(evidencia), '') IS NOT NULL;
  IF NOT retirar THEN
    -- No sobrescribir nombres en conflicto ni ignorar errores de unicidad.
    INSERT INTO evidencias_actividades (actividad_id, posicion, archivo)
    SELECT c.id, 1, c.evidencia FROM cronograma_actividades c
    WHERE NULLIF(TRIM(c.evidencia), '') IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM evidencias_actividades f
        WHERE f.actividad_id = c.id AND f.posicion = 1);
  END IF;

  SELECT COUNT(*) INTO verificadas FROM cronograma_actividades c
    JOIN evidencias_actividades f ON f.actividad_id = c.id AND f.posicion = 1
    WHERE NULLIF(TRIM(c.evidencia), '') IS NOT NULL
      AND CAST(f.archivo AS BINARY) = CAST(c.evidencia AS BINARY);
  SELECT COUNT(*) INTO sin_primera FROM (
    SELECT actividad_id FROM evidencias_actividades GROUP BY actividad_id
    HAVING MIN(posicion) <> 1 OR MAX(posicion) <> COUNT(*) OR COUNT(*) > 3
  ) inconsistentes;
  IF originales <> verificadas OR sin_primera <> 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Fotos inconsistentes. Se conserva la columna evidencia. Revisar posiciones y nombres.';
  END IF;
  COMMIT;
  SELECT originales, verificadas, sin_primera AS grupos_inconsistentes, 'OK' AS estado;
  IF retirar THEN
    ALTER TABLE cronograma_actividades DROP COLUMN evidencia;
  END IF;
END$$
DELIMITER ;
CALL ssu_migrar_fotos_v2(FALSE);
-- FIN FASE 1

-- FASE 2 MANUAL: solo con estado OK, respaldo verificado y servidor aún detenido.
-- Descomentar estas dos instrucciones y ejecutarlas antes de arrancar el backend nuevo.
-- CALL ssu_migrar_fotos_v2(TRUE);
-- DROP PROCEDURE ssu_migrar_fotos_v2;
-- FIN MIGRACION FOTOS SSU
