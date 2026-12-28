SET @ddl = IF(EXISTS (
  SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE()
    AND table_name = 'lecturas_comunicados_ssu' AND column_name = 'visualizado_en'
), 'SELECT 1', 'ALTER TABLE lecturas_comunicados_ssu MODIFY leido_en DATETIME NULL, ADD COLUMN visualizado_en DATETIME NULL');
PREPARE cambio FROM @ddl;
EXECUTE cambio;
DEALLOCATE PREPARE cambio;
