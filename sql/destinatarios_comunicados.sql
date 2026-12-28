-- Seleccionar primero la base de datos del portal.
SET @ssu_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'comunicados_ssu' AND COLUMN_NAME = 'destinatario'),
  'SELECT 1',
  'ALTER TABLE comunicados_ssu ADD COLUMN destinatario ENUM(''todos'',''alumno'',''docente supervisor'',''programa-academico'',''gestor-udh'') NOT NULL DEFAULT ''todos'''
);
PREPARE ssu_destinos FROM @ssu_ddl;
EXECUTE ssu_destinos;
DEALLOCATE PREPARE ssu_destinos;
