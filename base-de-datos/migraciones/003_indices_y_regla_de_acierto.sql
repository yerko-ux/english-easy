-- =====================================================================
--  Migracion 003 - Indices en todas las claves foraneas y regla de acierto
-- ---------------------------------------------------------------------
--  1) Toda clave foranea debe tener un indice que empiece por esa columna.
--     Sin el, cada JOIN y cada borrado en la tabla referenciada recorre la
--     tabla completa. Una prueba automatica revisa que no falte ninguno.
--  2) "Que cuenta como acierto" estaba escrito 7 veces como
--     resultado IN ('perfecto', 'aceptable'). Ahora vive en UNA funcion.
-- =====================================================================

CREATE INDEX ix_item_nivel                    ON item (nivel_id);
CREATE INDEX ix_intento_item                  ON intento (item_id);
CREATE INDEX ix_intento_modalidad             ON intento (modalidad_id);
CREATE INDEX ix_competencia_categoria_nivel   ON competencia (categoria_id, nivel_id);
CREATE INDEX ix_competencia_nivel             ON competencia (nivel_id);
CREATE INDEX ix_competencia_item_item         ON competencia_item (item_id);
CREATE INDEX ix_competencia_item_modalidad    ON competencia_item (modalidad_id);
CREATE INDEX ix_categoria_modalidad_modalidad ON categoria_modalidad (modalidad_id);

-- IMMUTABLE: con la misma entrada siempre da lo mismo (PostgreSQL puede optimizarla)
CREATE FUNCTION es_acierto(resultado varchar) RETURNS boolean
    LANGUAGE sql IMMUTABLE
    RETURN resultado IN ('perfecto', 'aceptable');

-- Las vistas se reescriben usando la funcion (mismas columnas, mismo resultado)
CREATE OR REPLACE VIEW v_ranking_competencia AS
SELECT
    p.competencia_id,
    p.usuario_id,
    u.nombre_usuario,
    count(r.orden) FILTER (WHERE es_acierto(r.resultado))::int          AS aciertos,
    count(r.orden)::int                                                 AS respondidas,
    (p.finalizada_en IS NOT NULL)                                       AS terminado,
    (extract(epoch FROM (p.finalizada_en - p.iniciada_en)) * 1000)::int AS milisegundos,
    rank() OVER (
        PARTITION BY p.competencia_id
        ORDER BY count(r.orden) FILTER (WHERE es_acierto(r.resultado)) DESC,
                 (p.finalizada_en - p.iniciada_en) ASC NULLS LAST
    )::int                                                              AS puesto
FROM participacion p
JOIN usuario u                    ON u.id = p.usuario_id
LEFT JOIN respuesta_competencia r ON r.participacion_id = p.id
GROUP BY p.id, u.nombre_usuario;

CREATE OR REPLACE VIEW v_progreso AS
SELECT
    i.usuario_id,
    it.categoria_id,
    it.nivel_id,
    i.modalidad_id,
    count(DISTINCT i.item_id)::int AS dominados
FROM intento i
JOIN item it ON it.id = i.item_id
WHERE es_acierto(i.resultado)
GROUP BY i.usuario_id, it.categoria_id, it.nivel_id, i.modalidad_id;
