-- =====================================================================
--  BORRA todas las tablas de la app (usuarios, progreso, competencias...)
--  Lo usa el comando "npm run bd:reiniciar", que pide confirmacion.
--  Despues de esto, las migraciones vuelven a crear todo desde cero.
-- =====================================================================

DROP VIEW  IF EXISTS v_ranking_competencia;
DROP VIEW  IF EXISTS v_progreso;
DROP FUNCTION IF EXISTS es_acierto(varchar);
DROP TABLE IF EXISTS respuesta_competencia;
DROP TABLE IF EXISTS participacion;
DROP TABLE IF EXISTS competencia_item;
DROP TABLE IF EXISTS competencia;
DROP TABLE IF EXISTS intento;
DROP TABLE IF EXISTS respuesta_alternativa;
DROP TABLE IF EXISTS item;
DROP TABLE IF EXISTS categoria_modalidad;
DROP TABLE IF EXISTS modalidad;
DROP TABLE IF EXISTS nivel;
DROP TABLE IF EXISTS categoria;
DROP TABLE IF EXISTS usuario;
DROP TABLE IF EXISTS migracion;
