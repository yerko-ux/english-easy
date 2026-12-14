-- =====================================================================
--  Migracion 004 - Nombres visibles de la app en ingles (inmersion)
-- ---------------------------------------------------------------------
--  Decision del equipo: la interfaz va casi toda en ingles. Solo se deja
--  en espanol lo imprescindible: el texto a traducir (item.texto_es),
--  la traduccion de las preguntas (item.pregunta_es) y la pronunciacion
--  aproximada (item.pronunciacion).
--  Los "codigo" no cambian: los usa el programa y las URL.
-- =====================================================================

UPDATE categoria SET nombre = 'Flash Cards',         descripcion = 'Look at the picture and learn the verb.'        WHERE codigo = 'flashcards';
UPDATE categoria SET nombre = 'Sentences',           descripcion = 'Build and understand full sentences.'           WHERE codigo = 'oraciones';
UPDATE categoria SET nombre = 'Questions & Answers', descripcion = 'Answer questions like in a real conversation.'  WHERE codigo = 'preguntas';
UPDATE categoria SET nombre = 'Common Phrases',      descripcion = 'Expressions people use every day.'              WHERE codigo = 'frases';
UPDATE categoria SET nombre = 'Songs',               descripcion = 'Practice pronunciation by singing. Coming soon!' WHERE codigo = 'canciones';

UPDATE nivel SET nombre = 'Basic'        WHERE codigo = 'basico';
UPDATE nivel SET nombre = 'Intermediate' WHERE codigo = 'medio';
UPDATE nivel SET nombre = 'Advanced'     WHERE codigo = 'avanzado';

UPDATE modalidad SET nombre = 'Writing',       descripcion = 'Write in English what you see.'               WHERE codigo = 'escritura';
UPDATE modalidad SET nombre = 'Pronunciation', descripcion = 'Read out loud and the microphone checks you.' WHERE codigo = 'pronunciacion';
UPDATE modalidad SET nombre = 'Listening',     descripcion = 'Listen and choose what it means.'             WHERE codigo = 'listening';
