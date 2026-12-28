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
