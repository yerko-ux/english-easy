-- Migration 005: replace picture flash cards with emoji-only word practice.
-- Existing progress and exercise IDs remain unchanged.

UPDATE categoria
SET nombre = 'Emoji Practice',
    descripcion = 'Learn English words using emoji clues.'
WHERE codigo = 'flashcards';

UPDATE item
SET imagen = NULL,
    emoji = CASE lower(texto_en)
      WHEN 'play' THEN '⚽'
      WHEN 'eat' THEN '🍽️'
      WHEN 'read' THEN '📖'
      WHEN 'learn' THEN '🧠'
      WHEN 'teach' THEN '🧑‍🏫'
      WHEN 'practice' THEN '✍️'
      WHEN 'sleep' THEN '😴'
      WHEN 'write' THEN '📝'
      WHEN 'sing' THEN '🎤'
      WHEN 'speak' THEN '🗣️'
      WHEN 'think' THEN '💭'
      WHEN 'call' THEN '📞'
      WHEN 'run' THEN '🏃'
      WHEN 'talk' THEN '💬'
      WHEN 'dance' THEN '💃'
      WHEN 'listen' THEN '👂'
      WHEN 'swim' THEN '🏊'
      WHEN 'cook' THEN '🍳'
      WHEN 'drink' THEN '🥤'
      WHEN 'walk' THEN '🚶'
      WHEN 'drive' THEN '🚗'
      WHEN 'climb' THEN '🧗'
      WHEN 'paint' THEN '🎨'
      WHEN 'cry' THEN '😢'
      WHEN 'laugh' THEN '😂'
      WHEN 'ride' THEN '🚴'
      WHEN 'build' THEN '🏗️'
      WHEN 'fix' THEN '🔧'
      WHEN 'grow' THEN '🌱'
      WHEN 'travel' THEN '🧳'
      WHEN 'wait' THEN '⏳'
      WHEN 'buy' THEN '🛒'
      WHEN 'send' THEN '📨'
      WHEN 'win' THEN '🏆'
      WHEN 'sneeze' THEN '🤧'
      WHEN 'whisper' THEN '🤫'
      ELSE '✨'
    END
WHERE categoria_id = (SELECT id FROM categoria WHERE codigo = 'flashcards');
