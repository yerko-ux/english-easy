-- =====================================================================
--  Migracion 001 - Esquema inicial (tablas, restricciones y vistas)
-- ---------------------------------------------------------------------
--  Las migraciones se aplican UNA sola vez y en orden (001, 002, 003...).
--  La tabla "migracion" recuerda cuales ya se aplicaron, asi la base se
--  actualiza sin perder datos. NUNCA edites una migracion ya aplicada:
--  para cambiar algo, crea un archivo nuevo (por ejemplo 003_...sql).
--
--  Convenciones:
--   - Nombres en espanol, en singular y en snake_case.
--   - Toda tabla tiene clave primaria; las claves foraneas tienen indice.
--   - Las reglas del negocio que la BD puede garantizar se escriben como
--     restricciones (NOT NULL, UNIQUE, CHECK, FOREIGN KEY), no solo en el codigo.
-- =====================================================================

-- ---------------------------------------------------------------------
--  USUARIOS
-- ---------------------------------------------------------------------
CREATE TABLE usuario (
    id               integer      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre_usuario   varchar(20)  NOT NULL
                     CONSTRAINT ck_usuario_nombre CHECK (nombre_usuario ~ '^[A-Za-z0-9_]{3,20}$'),
    contrasena_hash  varchar(100) NOT NULL,   -- nunca la contrasena en texto plano (bcrypt)
    creado_en        timestamptz  NOT NULL DEFAULT now()
);
-- "Ana" y "ana" se consideran el mismo usuario
CREATE UNIQUE INDEX ux_usuario_nombre ON usuario (lower(nombre_usuario));

-- ---------------------------------------------------------------------
--  CATALOGOS (datos fijos que describen el contenido)
-- ---------------------------------------------------------------------
CREATE TABLE categoria (
    id           smallint     PRIMARY KEY,
    codigo       varchar(20)  NOT NULL UNIQUE,     -- se usa en las URL: flashcards, oraciones...
    nombre       varchar(40)  NOT NULL,
    descripcion  varchar(200) NOT NULL,
    icono        varchar(8)   NOT NULL,
    orden        smallint     NOT NULL UNIQUE,
    disponible   boolean      NOT NULL DEFAULT true -- false = "Proximamente" (Canciones)
);

CREATE TABLE nivel (
    id      smallint    PRIMARY KEY,
    codigo  varchar(10) NOT NULL UNIQUE,           -- basico, medio, avanzado
    nombre  varchar(20) NOT NULL,
    orden   smallint    NOT NULL UNIQUE
);

CREATE TABLE modalidad (
    id           smallint     PRIMARY KEY,
    codigo       varchar(15)  NOT NULL UNIQUE,     -- escritura, pronunciacion, listening
    nombre       varchar(30)  NOT NULL,
    descripcion  varchar(200) NOT NULL
);

-- Que modalidades se practican en cada categoria (relacion N:M)
CREATE TABLE categoria_modalidad (
    categoria_id  smallint NOT NULL REFERENCES categoria (id),
    modalidad_id  smallint NOT NULL REFERENCES modalidad (id),
    PRIMARY KEY (categoria_id, modalidad_id)
);

-- ---------------------------------------------------------------------
--  CONTENIDO
-- ---------------------------------------------------------------------
-- Un item es una tarjeta, oracion, pregunta-respuesta o frase.
CREATE TABLE item (
    id             integer      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    categoria_id   smallint     NOT NULL REFERENCES categoria (id),
    nivel_id       smallint     NOT NULL REFERENCES nivel (id),
    orden          smallint     NOT NULL CHECK (orden > 0),
    texto_en       varchar(200) NOT NULL,          -- respuesta esperada, en ingles
    texto_es       varchar(200) NOT NULL,          -- su significado en espanol
    pregunta_en    varchar(200),                   -- solo en "Preguntas y respuestas"
    pregunta_es    varchar(200),
    pronunciacion  varchar(80),                    -- como suena, escrito "a la espanola"
    imagen         varchar(100),                   -- archivo dentro de /imagenes
    emoji          varchar(16),
    CONSTRAINT uq_item_posicion UNIQUE (categoria_id, nivel_id, orden),
    CONSTRAINT ck_item_pregunta CHECK ((pregunta_en IS NULL) = (pregunta_es IS NULL))
);
CREATE INDEX ix_item_categoria_nivel ON item (categoria_id, nivel_id);

-- Otras respuestas validas de un item (antes eran arreglos dentro del codigo).
--  sinonimo       -> se acepta al ESCRIBIR   (hold / hug)
--  suena_parecido -> se acepta al PRONUNCIAR (read / "red")
CREATE TABLE respuesta_alternativa (
    id       integer      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    item_id  integer      NOT NULL REFERENCES item (id) ON DELETE CASCADE,
    texto    varchar(200) NOT NULL,
    tipo     varchar(15)  NOT NULL CHECK (tipo IN ('sinonimo', 'suena_parecido')),
    CONSTRAINT uq_alternativa UNIQUE (item_id, tipo, texto)
);

-- ---------------------------------------------------------------------
--  PRACTICA: cada respuesta del usuario queda registrada
-- ---------------------------------------------------------------------
CREATE TABLE intento (
    id            integer      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id    integer      NOT NULL REFERENCES usuario (id) ON DELETE CASCADE,
    item_id       integer      NOT NULL REFERENCES item (id),
    modalidad_id  smallint     NOT NULL REFERENCES modalidad (id),
    respuesta     varchar(300),                    -- lo escrito o lo que entendio el microfono
    resultado     varchar(10)  NOT NULL
                  CHECK (resultado IN ('perfecto', 'aceptable', 'incorrecto', 'revelado')),
    creado_en     timestamptz  NOT NULL DEFAULT now()
);
CREATE INDEX ix_intento_usuario ON intento (usuario_id, modalidad_id, item_id);

-- ---------------------------------------------------------------------
--  COMPETENCIAS
-- ---------------------------------------------------------------------
CREATE TABLE competencia (
    id            integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo        char(6)     NOT NULL UNIQUE,     -- lo que se comparte: "K7P2QX"
    creador_id    integer     NOT NULL REFERENCES usuario (id) ON DELETE CASCADE,
    categoria_id  smallint    NOT NULL REFERENCES categoria (id),
    nivel_id      smallint    NOT NULL REFERENCES nivel (id),
    modo          varchar(10) NOT NULL CHECK (modo IN ('escrito', 'oral', 'mixto')),
    creada_en     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ix_competencia_creador ON competencia (creador_id);

-- Los ejercicios sorteados para una competencia (iguales para todos los participantes).
-- La cantidad de ejercicios NO se guarda en "competencia": se calcula contando estas
-- filas (asi no puede quedar desactualizada -> 3FN).
CREATE TABLE competencia_item (
    competencia_id  integer  NOT NULL REFERENCES competencia (id) ON DELETE CASCADE,
    orden           smallint NOT NULL CHECK (orden > 0),
    item_id         integer  NOT NULL REFERENCES item (id),
    modalidad_id    smallint NOT NULL REFERENCES modalidad (id),
    PRIMARY KEY (competencia_id, orden),
    CONSTRAINT uq_competencia_item UNIQUE (competencia_id, item_id)
);

-- Un usuario juega cada competencia UNA sola vez (UNIQUE).
CREATE TABLE participacion (
    id              integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    competencia_id  integer     NOT NULL REFERENCES competencia (id) ON DELETE CASCADE,
    usuario_id      integer     NOT NULL REFERENCES usuario (id) ON DELETE CASCADE,
    iniciada_en     timestamptz NOT NULL DEFAULT now(),
    finalizada_en   timestamptz,
    CONSTRAINT uq_participacion UNIQUE (competencia_id, usuario_id),
    CONSTRAINT ck_participacion_fechas CHECK (finalizada_en IS NULL OR finalizada_en >= iniciada_en)
);
CREATE INDEX ix_participacion_usuario ON participacion (usuario_id);

-- Cada ejercicio de la competencia se responde una sola vez (clave primaria).
CREATE TABLE respuesta_competencia (
    participacion_id  integer      NOT NULL REFERENCES participacion (id) ON DELETE CASCADE,
    orden             smallint     NOT NULL CHECK (orden > 0),
    respuesta         varchar(300),
    resultado         varchar(10)  NOT NULL CHECK (resultado IN ('perfecto', 'aceptable', 'incorrecto')),
    respondida_en     timestamptz  NOT NULL DEFAULT now(),
    PRIMARY KEY (participacion_id, orden)
);

-- ---------------------------------------------------------------------
--  VISTAS (consultas guardadas)
-- ---------------------------------------------------------------------

-- Ranking de cada competencia:
--   1) mas aciertos primero
--   2) si empatan, el que tardo MENOS
--   3) quien aun no termina va despues de los que terminaron con los mismos aciertos
-- RANK() da el mismo puesto a los empates exactos (1, 1, 3...).
CREATE VIEW v_ranking_competencia AS
SELECT
    p.competencia_id,
    p.usuario_id,
    u.nombre_usuario,
    count(r.orden) FILTER (WHERE r.resultado IN ('perfecto', 'aceptable'))::int AS aciertos,
    count(r.orden)::int                                                      AS respondidas,
    (p.finalizada_en IS NOT NULL)                                            AS terminado,
    (extract(epoch FROM (p.finalizada_en - p.iniciada_en)) * 1000)::int      AS milisegundos,
    rank() OVER (
        PARTITION BY p.competencia_id
        ORDER BY count(r.orden) FILTER (WHERE r.resultado IN ('perfecto', 'aceptable')) DESC,
                 (p.finalizada_en - p.iniciada_en) ASC NULLS LAST
    )::int                                                                   AS puesto
FROM participacion p
JOIN usuario u                    ON u.id = p.usuario_id
LEFT JOIN respuesta_competencia r ON r.participacion_id = p.id
GROUP BY p.id, u.nombre_usuario;

-- Progreso de practica: items distintos que el usuario ya domina
-- (respondio bien al menos una vez) por categoria, nivel y modalidad.
CREATE VIEW v_progreso AS
SELECT
    i.usuario_id,
    it.categoria_id,
    it.nivel_id,
    i.modalidad_id,
    count(DISTINCT i.item_id)::int AS dominados
FROM intento i
JOIN item it ON it.id = i.item_id
WHERE i.resultado IN ('perfecto', 'aceptable')
GROUP BY i.usuario_id, it.categoria_id, it.nivel_id, i.modalidad_id;
