-- Solo para una base nueva de pruebas en MySQL 8.0.35.
-- Ejecutar con el cliente mysql sin --force. Si la base existe, detenerse.
-- No ejecutar ssu_v2.sql despues. No contiene cuentas ni expedientes.
SET NAMES utf8mb4;
CREATE DATABASE ssu_pruebas CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE ssu_pruebas;

CREATE TABLE `contactos` (
  `id_contacto` int NOT NULL AUTO_INCREMENT,
  `nombre_completo` varchar(150) NOT NULL,
  `correo_electronico` varchar(150) NOT NULL,
  `tipo_usuario` enum('ESTUDIANTE','SUPERVISOR','ADMINISTRATIVO','OTRO') NOT NULL,
  `mensaje` text NOT NULL,
  `estado` enum('PENDIENTE','ATENDIDO') NOT NULL DEFAULT 'PENDIENTE',
  `fecha_registro` datetime NOT NULL,
  `clave_envio` char(64) CHARACTER SET ascii COLLATE ascii_bin DEFAULT NULL,
  `estado_correo` enum('enviando','enviado','fallido','incierto') DEFAULT NULL,
  PRIMARY KEY (`id_contacto`),
  UNIQUE KEY `uq_contactos_envio` (`clave_envio`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `envios_correo_ssu` (
  `clave` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `usuario_id` int NOT NULL,
  `tipo` varchar(40) NOT NULL,
  `trabajo_id` int NOT NULL,
  `actividad_id` int DEFAULT NULL,
  `intentos` int unsigned NOT NULL DEFAULT '0',
  `proximo_intento` datetime NOT NULL,
  `reserva` char(36) DEFAULT NULL,
  `enviado_en` datetime DEFAULT NULL,
  `ultimo_error` varchar(60) DEFAULT NULL,
  PRIMARY KEY (`clave`),
  KEY `idx_correo_usuario` (`usuario_id`,`tipo`),
  KEY `idx_correo_reserva` (`reserva`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `facultades` (
  `id_facultad` int NOT NULL AUTO_INCREMENT,
  `nombre_facultad` varchar(255) NOT NULL,
  PRIMARY KEY (`id_facultad`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `linea_de_accion` (
  `id_linea` int NOT NULL AUTO_INCREMENT,
  `nombre_linea` varchar(255) NOT NULL,
  PRIMARY KEY (`id_linea`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `periodos_academicos` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(60) NOT NULL,
  `inicio` date NOT NULL,
  `fin` date NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_periodo_nombre` (`nombre`),
  CONSTRAINT `chk_periodo_fechas` CHECK ((`inicio` <= `fin`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `procedimientos_ssu` (
  `id` int NOT NULL AUTO_INCREMENT,
  `tipo` varchar(50) NOT NULL,
  `trabajo_social_id` int NOT NULL,
  `gestor_id` int NOT NULL,
  `fecha` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `motivo` varchar(1000) NOT NULL,
  `autorizacion` varchar(255) NOT NULL,
  `detalle` json NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_procedimiento_trabajo` (`trabajo_social_id`,`tipo`),
  KEY `idx_procedimiento_tipo` (`tipo`,`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `recuperacion_documentos_ssu` (
  `trabajo_id` int NOT NULL,
  `campo` varchar(48) NOT NULL,
  `usuario_id` int NOT NULL,
  `solicitud` json NOT NULL,
  `huella` char(64) NOT NULL,
  `reserva` char(36) NOT NULL,
  `revisar_en` datetime NOT NULL,
  `intentos` int unsigned NOT NULL DEFAULT '0',
  `creado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`trabajo_id`,`campo`),
  KEY `ix_recuperacion_documentos` (`revisar_en`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `roles` (
  `id_rol` int NOT NULL AUTO_INCREMENT,
  `nombre_rol` varchar(255) NOT NULL,
  PRIMARY KEY (`id_rol`),
  UNIQUE KEY `nombre_rol` (`nombre_rol`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `system_config` (
  `id` int NOT NULL AUTO_INCREMENT,
  `master_password_hash` varchar(255) NOT NULL,
  `updated_at` datetime NOT NULL,
  `registro_habilitado` tinyint(1) NOT NULL DEFAULT '1',
  `inicio_servicio_social_habilitado` tinyint(1) NOT NULL DEFAULT '1',
  `subida_plan_servicio_social_habilitada` tinyint(1) NOT NULL DEFAULT '1',
  `dias_anticipacion` smallint unsigned NOT NULL DEFAULT '5',
  `dias_entrega` smallint unsigned NOT NULL DEFAULT '10',
  `dias_correccion` smallint unsigned NOT NULL DEFAULT '2',
  `dias_sin_avance` smallint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `usuario` (
  `id_usuario` int NOT NULL AUTO_INCREMENT,
  `email` varchar(255) NOT NULL,
  `dni` varchar(8) DEFAULT NULL,
  `whatsapp` varchar(15) NOT NULL,
  `rol_id` int NOT NULL,
  `primera_vez` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_usuario`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `dni` (`dni`),
  KEY `rol_id` (`rol_id`),
  CONSTRAINT `usuario_ibfk_1` FOREIGN KEY (`rol_id`) REFERENCES `roles` (`id_rol`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `comunicados_ssu` (
  prioridad ENUM('informativo','importante','urgente') NOT NULL DEFAULT 'informativo',
  inicio_en DATETIME NULL,
  fin_en DATETIME NULL,
  destinatario ENUM('todos','alumno','docente supervisor','programa-academico','gestor-udh') NOT NULL DEFAULT 'todos',
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `titulo` varchar(120) NOT NULL,
  `contenido` text NOT NULL,
  `gestor_id` int NOT NULL,
  `publicado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `retirado_en` datetime DEFAULT NULL,
  `retirado_por` int DEFAULT NULL,
  `clave_publicacion` char(64) CHARACTER SET ascii COLLATE ascii_bin DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_comunicados_publicacion` (`clave_publicacion`),
  KEY `ix_comunicados_vigentes` (`retirado_en`,`id`),
  KEY `gestor_id` (`gestor_id`),
  KEY `retirado_por` (`retirado_por`),
  CONSTRAINT `comunicados_ssu_ibfk_1` FOREIGN KEY (`gestor_id`) REFERENCES `usuario` (`id_usuario`),
  CONSTRAINT `comunicados_ssu_ibfk_2` FOREIGN KEY (`retirado_por`) REFERENCES `usuario` (`id_usuario`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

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

CREATE TABLE `documentos_oficiales` (
  `id_documento` int NOT NULL AUTO_INCREMENT,
  `titulo` varchar(255) NOT NULL,
  `nombre_original` varchar(255) NOT NULL,
  `nombre_archivo` varchar(255) NOT NULL,
  `ruta_archivo` varchar(500) NOT NULL,
  `tipo` varchar(20) NOT NULL DEFAULT 'PDF',
  `mime_type` varchar(100) NOT NULL DEFAULT 'application/pdf',
  `tamano_bytes` bigint DEFAULT NULL,
  `estado` enum('VIGENTE','NO_VIGENTE') NOT NULL DEFAULT 'VIGENTE',
  `publicado` tinyint(1) NOT NULL DEFAULT '1',
  `orden` int NOT NULL DEFAULT '0',
  `usuario_carga_id` int NOT NULL,
  `fecha_carga` datetime NOT NULL,
  `fecha_actualizacion` datetime NOT NULL,
  PRIMARY KEY (`id_documento`),
  UNIQUE KEY `nombre_archivo` (`nombre_archivo`),
  KEY `usuario_carga_id` (`usuario_carga_id`),
  KEY `documentos_oficiales_estado` (`estado`),
  KEY `documentos_oficiales_publicado` (`publicado`),
  KEY `documentos_oficiales_orden` (`orden`),
  CONSTRAINT `documentos_oficiales_ibfk_1` FOREIGN KEY (`usuario_carga_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `labores_sociales` (
  `id_labores` int NOT NULL AUTO_INCREMENT,
  `nombre_labores` varchar(255) NOT NULL,
  `linea_accion_id` int NOT NULL,
  `max_integrantes` int NOT NULL DEFAULT '11',
  `min_integrantes` int NOT NULL DEFAULT '2',
  `tipo_pertinencia` enum('sin_clasificar','especifica','transversal') NOT NULL DEFAULT 'sin_clasificar',
  PRIMARY KEY (`id_labores`),
  KEY `linea_accion_id` (`linea_accion_id`),
  CONSTRAINT `labores_sociales_ibfk_1` FOREIGN KEY (`linea_accion_id`) REFERENCES `linea_de_accion` (`id_linea`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `notificaciones_ssu` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `clave` char(64) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
  `usuario_id` int NOT NULL,
  `trabajo_social_id` int NOT NULL,
  `tipo` varchar(40) NOT NULL,
  `titulo` varchar(120) NOT NULL,
  `mensaje` text NOT NULL,
  `vigente` tinyint(1) NOT NULL DEFAULT '1',
  `fecha_lectura` datetime DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `clave` (`clave`),
  KEY `ix_usuario_avisos` (`usuario_id`,`vigente`,`id`),
  KEY `ix_vigentes` (`vigente`,`id`),
  CONSTRAINT `fk_avisos_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `programas_academicos` (
  `id_programa` int NOT NULL AUTO_INCREMENT,
  `nombre_programa` varchar(255) NOT NULL,
  `id_facultad` int NOT NULL,
  `usuario_id` int DEFAULT NULL,
  PRIMARY KEY (`id_programa`),
  KEY `id_facultad` (`id_facultad`),
  KEY `usuario_id` (`usuario_id`),
  CONSTRAINT `programas_academicos_ibfk_599` FOREIGN KEY (`id_facultad`) REFERENCES `facultades` (`id_facultad`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `programas_academicos_ibfk_600` FOREIGN KEY (`usuario_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `docentes` (
  `id_docente` int NOT NULL AUTO_INCREMENT,
  `nombre_docente` varchar(255) DEFAULT NULL,
  `programa_academico_id` int DEFAULT NULL,
  `id_usuario` int NOT NULL,
  `firma_digital` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id_docente`),
  UNIQUE KEY `uq_docentes_usuario` (`id_usuario`),
  KEY `programa_academico_id` (`programa_academico_id`),
  CONSTRAINT `docentes_ibfk_1066` FOREIGN KEY (`programa_academico_id`) REFERENCES `programas_academicos` (`id_programa`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `docentes_ibfk_1068` FOREIGN KEY (`id_usuario`) REFERENCES `usuario` (`id_usuario`) ON UPDATE CASCADE,
  CONSTRAINT `fk_usuario` FOREIGN KEY (`id_usuario`) REFERENCES `usuario` (`id_usuario`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `estudiantes` (
  `id_estudiante` int NOT NULL AUTO_INCREMENT,
  `nombre_estudiante` varchar(255) NOT NULL,
  `programa_academico_id` int NOT NULL,
  `id_usuario` int NOT NULL,
  `codigo` varchar(20) NOT NULL,
  `sede` enum('HUÁNUCO','LEONCIO PRADO') DEFAULT NULL,
  `modalidad` enum('PRESENCIAL','SEMI-PRESENCIAL') DEFAULT NULL,
  `estado` enum('ATENDIDO','NO_ATENDIDO') NOT NULL DEFAULT 'NO_ATENDIDO',
  PRIMARY KEY (`id_estudiante`),
  UNIQUE KEY `codigo` (`codigo`),
  UNIQUE KEY `uq_estudiantes_usuario` (`id_usuario`),
  KEY `programa_academico_id` (`programa_academico_id`),
  CONSTRAINT `estudiantes_ibfk_836` FOREIGN KEY (`programa_academico_id`) REFERENCES `programas_academicos` (`id_programa`) ON UPDATE CASCADE,
  CONSTRAINT `estudiantes_ibfk_837` FOREIGN KEY (`id_usuario`) REFERENCES `usuario` (`id_usuario`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `labores_programas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `labor_social_id` int NOT NULL,
  `programa_academico_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_labor_programa` (`labor_social_id`,`programa_academico_id`),
  KEY `fk_lp_programa` (`programa_academico_id`),
  CONSTRAINT `fk_lp_labor` FOREIGN KEY (`labor_social_id`) REFERENCES `labores_sociales` (`id_labores`) ON DELETE CASCADE,
  CONSTRAINT `fk_lp_programa` FOREIGN KEY (`programa_academico_id`) REFERENCES `programas_academicos` (`id_programa`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `trabajo_social_seleccionado` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuario_id` int NOT NULL,
  `programa_academico_id` int NOT NULL,
  `docente_id` int NOT NULL,
  `labor_social_id` int NOT NULL,
  `conformidad_plan_social` enum('pendiente','aceptado','rechazado') DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  `estado_plan_labor_social` enum('pendiente','aceptado','rechazado') DEFAULT 'pendiente',
  `facultad_id` int NOT NULL,
  `archivo_plan_social` varchar(255) DEFAULT NULL,
  `tipo_servicio_social` enum('individual','grupal') NOT NULL DEFAULT 'individual',
  `carta_aceptacion_pdf` varchar(255) DEFAULT NULL,
  `solicitud_termino` enum('no_solicitada','solicitada','aprobada','rechazada') NOT NULL DEFAULT 'no_solicitada',
  `carta_termino_pdf` varchar(255) DEFAULT NULL,
  `informe_final_pdf` varchar(255) DEFAULT NULL,
  `estado_informe_final` enum('pendiente','aprobado','rechazado') NOT NULL DEFAULT 'pendiente',
  `certificado_final` varchar(255) DEFAULT NULL,
  `linea_accion_id` int NOT NULL,
  `anulado_en` datetime DEFAULT NULL,
  `ultimo_avance` datetime DEFAULT NULL,
  `periodo_academico_id` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `usuario_id` (`usuario_id`),
  KEY `programa_academico_id` (`programa_academico_id`),
  KEY `docente_id` (`docente_id`),
  KEY `labor_social_id` (`labor_social_id`),
  KEY `facultad_id` (`facultad_id`),
  KEY `linea_accion_id` (`linea_accion_id`),
  KEY `idx_trabajo_periodo` (`periodo_academico_id`),
  CONSTRAINT `fk_trabajo_periodo` FOREIGN KEY (`periodo_academico_id`) REFERENCES `periodos_academicos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `trabajo_social_seleccionado_ibfk_1953` FOREIGN KEY (`usuario_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `trabajo_social_seleccionado_ibfk_1954` FOREIGN KEY (`programa_academico_id`) REFERENCES `programas_academicos` (`id_programa`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `trabajo_social_seleccionado_ibfk_1955` FOREIGN KEY (`docente_id`) REFERENCES `docentes` (`id_docente`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `trabajo_social_seleccionado_ibfk_1956` FOREIGN KEY (`labor_social_id`) REFERENCES `labores_sociales` (`id_labores`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `trabajo_social_seleccionado_ibfk_1957` FOREIGN KEY (`facultad_id`) REFERENCES `facultades` (`id_facultad`) ON UPDATE CASCADE,
  CONSTRAINT `trabajo_social_seleccionado_ibfk_1958` FOREIGN KEY (`linea_accion_id`) REFERENCES `linea_de_accion` (`id_linea`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `autorizaciones_dos_meses` (
  `id` int NOT NULL AUTO_INCREMENT,
  `trabajo_social_id` int NOT NULL,
  `vigente` tinyint(1) NOT NULL DEFAULT '1',
  `gestor_id` int NOT NULL,
  `numero_autorizacion` varchar(100) NOT NULL,
  `fecha_autorizacion` date NOT NULL,
  `motivo` text NOT NULL,
  `fecha_registro` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_dos_meses_vigente` (((case when (`vigente` = 1) then `trabajo_social_id` end))),
  KEY `trabajo_social_id` (`trabajo_social_id`),
  KEY `gestor_id` (`gestor_id`),
  CONSTRAINT `autorizaciones_dos_meses_ibfk_1` FOREIGN KEY (`trabajo_social_id`) REFERENCES `trabajo_social_seleccionado` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `autorizaciones_dos_meses_ibfk_3` FOREIGN KEY (`gestor_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `autorizaciones_dos_meses_detalle` (
  `id` int NOT NULL AUTO_INCREMENT,
  `autorizacion_id` int NOT NULL,
  `estudiante_id` int NOT NULL,
  `rol` enum('responsable','integrante') NOT NULL,
  `cursos_culminados` tinyint(1) NOT NULL,
  `solo_ssu_pendiente` tinyint(1) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_dos_meses_estudiante` (`autorizacion_id`,`estudiante_id`),
  UNIQUE KEY `uq_dos_meses_responsable` (((case when (`rol` = _utf8mb4'responsable') then `autorizacion_id` end))),
  KEY `fk_dos_meses_detalle_est` (`estudiante_id`),
  CONSTRAINT `fk_dos_meses_detalle_aut` FOREIGN KEY (`autorizacion_id`) REFERENCES `autorizaciones_dos_meses` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_dos_meses_detalle_est` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id_estudiante`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `borradores_plan` (
  `trabajo_social_id` int NOT NULL,
  `campos` json NOT NULL,
  `actividades` json NOT NULL,
  `paso_actual` tinyint unsigned NOT NULL DEFAULT '1',
  `archivo_convenio` varchar(255) DEFAULT NULL,
  `version` int NOT NULL DEFAULT '0',
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`trabajo_social_id`),
  CONSTRAINT `fk_borrador_trabajo` FOREIGN KEY (`trabajo_social_id`) REFERENCES `trabajo_social_seleccionado` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `chk_borrador_actividades` CHECK ((json_type(`actividades`) = _utf8mb4'ARRAY')),
  CONSTRAINT `chk_borrador_campos` CHECK ((json_type(`campos`) = _utf8mb4'OBJECT')),
  CONSTRAINT `chk_borrador_paso` CHECK ((`paso_actual` between 1 and 6))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `cartas_aceptacion` (
  `id` int NOT NULL AUTO_INCREMENT,
  `trabajo_id` int NOT NULL,
  `estudiante_id` int NOT NULL,
  `nombre_archivo_pdf` varchar(255) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_ca_trabajo_estudiante` (`trabajo_id`,`estudiante_id`),
  KEY `fk_ca_estudiante` (`estudiante_id`),
  CONSTRAINT `cartas_aceptacion_ibfk_1` FOREIGN KEY (`trabajo_id`) REFERENCES `trabajo_social_seleccionado` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_ca_estudiante` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id_estudiante`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `cartas_termino` (
  `id` int NOT NULL AUTO_INCREMENT,
  `trabajo_id` int NOT NULL,
  `estudiante_id` int NOT NULL,
  `nombre_archivo_pdf` varchar(255) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_ct_trabajo_estudiante` (`trabajo_id`,`estudiante_id`),
  KEY `fk_ct_estudiante` (`estudiante_id`),
  CONSTRAINT `cartas_termino_ibfk_1` FOREIGN KEY (`trabajo_id`) REFERENCES `trabajo_social_seleccionado` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ct_estudiante` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id_estudiante`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `certificados_final_miembros` (
  `id` int NOT NULL AUTO_INCREMENT,
  `trabajo_id` int NOT NULL,
  `estudiante_id` int NOT NULL,
  `nombre_archivo_pdf` varchar(255) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cfm_trabajo_estudiante` (`trabajo_id`,`estudiante_id`),
  KEY `fk_cfm_estudiante` (`estudiante_id`),
  CONSTRAINT `certificados_final_miembros_ibfk_1` FOREIGN KEY (`trabajo_id`) REFERENCES `trabajo_social_seleccionado` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_cfm_estudiante` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id_estudiante`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `cronograma_actividades` (
  `id` int NOT NULL AUTO_INCREMENT,
  `trabajo_social_id` int NOT NULL,
  `actividad` text NOT NULL,
  `justificacion` text,
  `fecha` date NOT NULL,
  `resultados` text,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  `evidencia` varchar(255) DEFAULT NULL,
  `fecha_fin` date DEFAULT NULL,
  `estado` enum('aprobado','observado','pendiente') DEFAULT NULL,
  `observacion` text,
  `fecha_fin_primero` datetime DEFAULT NULL,
  `horas` decimal(8,2) DEFAULT NULL,
  `correccion_habilitada` tinyint(1) NOT NULL DEFAULT '0',
  `fecha_observacion` datetime DEFAULT NULL,
  `fecha_limite_reenvio` datetime DEFAULT NULL,
  `plazos_evidencia` json DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cronograma_trabajo_actividad` (`trabajo_social_id`,`id`),
  CONSTRAINT `cronograma_actividades_ibfk_1` FOREIGN KEY (`trabajo_social_id`) REFERENCES `trabajo_social_seleccionado` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `habilitaciones_evidencias` (
  `id` int NOT NULL AUTO_INCREMENT,
  `trabajo_social_id` int NOT NULL,
  `actividad_id` int NOT NULL,
  `usuario_id` int NOT NULL,
  `numero_omision` int unsigned NOT NULL,
  `numero_habilitacion` int unsigned NOT NULL,
  `tipo_plazo` enum('entrega','correccion') NOT NULL,
  `motivo` text NOT NULL,
  `documento_autorizacion` varchar(255) NOT NULL,
  `fecha_limite_anterior` datetime(3) NOT NULL,
  `fecha_habilitacion` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `nueva_fecha_limite` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_he_turno` (`trabajo_social_id`,`numero_habilitacion`),
  UNIQUE KEY `uq_he_omision` (`trabajo_social_id`,`numero_omision`),
  UNIQUE KEY `uq_he_vencimiento` (`actividad_id`,`tipo_plazo`,`fecha_limite_anterior`),
  KEY `idx_he_trabajo_actividad` (`trabajo_social_id`,`actividad_id`),
  KEY `fk_he_gestor` (`usuario_id`),
  CONSTRAINT `fk_he_actividad` FOREIGN KEY (`trabajo_social_id`, `actividad_id`) REFERENCES `cronograma_actividades` (`trabajo_social_id`, `id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_he_gestor` FOREIGN KEY (`usuario_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_he_trabajo` FOREIGN KEY (`trabajo_social_id`) REFERENCES `trabajo_social_seleccionado` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `ck_he_fechas` CHECK (((`fecha_limite_anterior` < `fecha_habilitacion`) and (`fecha_habilitacion` < `nueva_fecha_limite`))),
  CONSTRAINT `ck_he_numeros` CHECK (((`numero_omision` > 0) and (`numero_habilitacion` > 0))),
  CONSTRAINT `ck_he_plazo` CHECK ((`tipo_plazo` in (_utf8mb4'entrega',_utf8mb4'correccion'))),
  CONSTRAINT `ck_he_respaldo` CHECK (((char_length(trim(`motivo`)) > 0) and (char_length(trim(`documento_autorizacion`)) > 0)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `integrantes_grupo` (
  `id_integrante` int NOT NULL AUTO_INCREMENT,
  `trabajo_social_id` int NOT NULL,
  `estudiante_id` int NOT NULL,
  `estado` varchar(30) NOT NULL DEFAULT 'NO_ATENDIDO',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id_integrante`),
  UNIQUE KEY `uq_integrantes_trabajo_estudiante` (`trabajo_social_id`,`estudiante_id`),
  KEY `fk_integrantes_estudiante` (`estudiante_id`),
  CONSTRAINT `fk_integrantes_estudiante` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id_estudiante`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `integrantes_grupo_ibfk_1` FOREIGN KEY (`trabajo_social_id`) REFERENCES `trabajo_social_seleccionado` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `observaciones_trabajo_social` (
  `id` int NOT NULL AUTO_INCREMENT,
  `trabajo_id` int NOT NULL,
  `usuario_id` int DEFAULT NULL,
  `tipo` varchar(50) NOT NULL DEFAULT 'declinar',
  `observacion` text NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `trabajo_id` (`trabajo_id`),
  KEY `usuario_id` (`usuario_id`),
  CONSTRAINT `observaciones_trabajo_social_ibfk_1` FOREIGN KEY (`trabajo_id`) REFERENCES `trabajo_social_seleccionado` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `observaciones_trabajo_social_ibfk_2` FOREIGN KEY (`usuario_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `registros_excepcionales` (
  `id_registro_excepcional` int NOT NULL AUTO_INCREMENT,
  `trabajo_social_id` int NOT NULL,
  `gestor_id` int NOT NULL,
  `motivo` text NOT NULL,
  `numero_autorizacion` varchar(100) NOT NULL,
  `documento_autorizacion` varchar(255) NOT NULL,
  `fecha_autorizacion` date NOT NULL,
  `fecha_registro` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_registro_excepcional`),
  UNIQUE KEY `uq_excepcional_trabajo` (`trabajo_social_id`),
  KEY `fk_excepcional_gestor` (`gestor_id`),
  CONSTRAINT `fk_excepcional_gestor` FOREIGN KEY (`gestor_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE RESTRICT,
  CONSTRAINT `fk_excepcional_trabajo` FOREIGN KEY (`trabajo_social_id`) REFERENCES `trabajo_social_seleccionado` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO roles (id_rol, nombre_rol) VALUES
(1, 'gestor-udh'), (2, 'docente supervisor'), (3, 'alumno'), (4, 'programa-academico');

-- Clave maestra inactiva hasta configurar un hash bcrypt propio.
INSERT INTO system_config (id, master_password_hash, updated_at)
VALUES (1, 'DESHABILITADA', NOW());
