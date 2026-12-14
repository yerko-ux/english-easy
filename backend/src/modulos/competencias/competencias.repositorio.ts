import type { BaseDatos } from "../../bd/baseDatos.js";
import type { CodigoModalidad } from "../contenido/contenido.repositorio.js";
import type { Modo } from "./competencias.reglas.js";

// Todo el SQL de las competencias vive aqui (el servicio no conoce SQL).
// Se crea uno por conexion: dentro de una transaccion se usa crearRepositorioCompetencias(tx).

export interface FilaCompetencia {
  id: number;
  codigo: string;
  modo: Modo;
  creador: string;
  categoria_id: number;
  nivel_id: number;
  categoria: string;
  nivel: string;
  total: number;
}

export interface FilaParticipacion {
  id: number;
  finalizada_en: Date | null;
}

export interface FilaRanking {
  puesto: number;
  nombre_usuario: string;
  aciertos: number;
  respondidas: number;
  terminado: boolean;
  milisegundos: number | null;
}

export interface ResumenCompetencia {
  codigo: string;
  modo: Modo;
  creadaEn: Date;
  categoria: string;
  nivel: string;
  creador: string;
  total: number;
  participantes: number;
  miPuesto: number | null;
  misAciertos: number | null;
  terminado: boolean | null;
}

export interface NuevaCompetencia {
  codigo: string;
  creadorId: number;
  categoriaId: number;
  nivelId: number;
  modo: Modo;
}

export interface EjercicioAsignado {
  orden: number;
  item_id: number;
  modalidad: CodigoModalidad;
}

export interface NuevaRespuesta {
  participacionId: number;
  orden: number;
  respuesta: string | null;
  resultado: string;
}

const LARGO_MAXIMO_RESPUESTA = 300; // igual que la columna respuesta_competencia.respuesta

export function crearRepositorioCompetencias(bd: BaseDatos) {
  return {
    async buscarPorCodigo(codigo: string): Promise<FilaCompetencia | undefined> {
      const [fila] = await bd.consultar<FilaCompetencia>(
        `SELECT co.id, co.codigo, co.modo, co.categoria_id, co.nivel_id, u.nombre_usuario AS creador,
                c.nombre AS categoria, n.nombre AS nivel,
                (SELECT count(*)::int FROM competencia_item ci WHERE ci.competencia_id = co.id) AS total
         FROM competencia co
         JOIN usuario u   ON u.id = co.creador_id
         JOIN categoria c ON c.id = co.categoria_id
         JOIN nivel n     ON n.id = co.nivel_id
         WHERE co.codigo = $1`,
        [codigo],
      );
      return fila;
    },

    /** Devuelve el id. Lanza el error 23505 si el codigo ya existe (UNIQUE). */
    async crear(nueva: NuevaCompetencia): Promise<number> {
      const [fila] = await bd.consultar<{ id: number }>(
        `INSERT INTO competencia (codigo, creador_id, categoria_id, nivel_id, modo)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [nueva.codigo, nueva.creadorId, nueva.categoriaId, nueva.nivelId, nueva.modo],
      );
      return fila!.id;
    },

    async agregarEjercicio(competenciaId: number, orden: number, itemId: number, modalidadId: number): Promise<void> {
      await bd.consultar(
        `INSERT INTO competencia_item (competencia_id, orden, item_id, modalidad_id) VALUES ($1, $2, $3, $4)`,
        [competenciaId, orden, itemId, modalidadId],
      );
    },

    /** Competencias que el usuario creo o en las que participo (las 50 mas recientes). */
    listarDelUsuario(usuarioId: number): Promise<ResumenCompetencia[]> {
      return bd.consultar<ResumenCompetencia>(
        `SELECT co.codigo, co.modo, co.creada_en AS "creadaEn",
                c.nombre AS categoria, n.nombre AS nivel, u.nombre_usuario AS creador,
                (SELECT count(*)::int FROM competencia_item ci WHERE ci.competencia_id = co.id) AS total,
                (SELECT count(*)::int FROM participacion p WHERE p.competencia_id = co.id) AS participantes,
                r.puesto AS "miPuesto", r.aciertos AS "misAciertos", r.terminado AS "terminado"
         FROM competencia co
         JOIN categoria c ON c.id = co.categoria_id
         JOIN nivel n     ON n.id = co.nivel_id
         JOIN usuario u   ON u.id = co.creador_id
         LEFT JOIN v_ranking_competencia r ON r.competencia_id = co.id AND r.usuario_id = $1
         WHERE co.creador_id = $1 OR r.usuario_id IS NOT NULL
         ORDER BY co.creada_en DESC
         LIMIT 50`,
        [usuarioId],
      );
    },

    ranking(competenciaId: number): Promise<FilaRanking[]> {
      return bd.consultar<FilaRanking>(
        `SELECT puesto, nombre_usuario, aciertos, respondidas, terminado, milisegundos
         FROM v_ranking_competencia
         WHERE competencia_id = $1
         ORDER BY puesto, nombre_usuario`,
        [competenciaId],
      );
    },

    async participacion(competenciaId: number, usuarioId: number): Promise<FilaParticipacion | null> {
      const [fila] = await bd.consultar<FilaParticipacion>(
        "SELECT id, finalizada_en FROM participacion WHERE competencia_id = $1 AND usuario_id = $2",
        [competenciaId, usuarioId],
      );
      return fila ?? null;
    },

    /** Crea la participacion si no existia (si ya existia, no hace nada). */
    async unirse(competenciaId: number, usuarioId: number): Promise<void> {
      await bd.consultar(
        `INSERT INTO participacion (competencia_id, usuario_id) VALUES ($1, $2)
         ON CONFLICT (competencia_id, usuario_id) DO NOTHING`,
        [competenciaId, usuarioId],
      );
    },

    ejerciciosPendientes(competenciaId: number, participacionId: number): Promise<EjercicioAsignado[]> {
      return bd.consultar<EjercicioAsignado>(
        `SELECT ci.orden, ci.item_id, m.codigo AS modalidad
         FROM competencia_item ci
         JOIN modalidad m ON m.id = ci.modalidad_id
         WHERE ci.competencia_id = $1
           AND NOT EXISTS (SELECT 1 FROM respuesta_competencia r
                           WHERE r.participacion_id = $2 AND r.orden = ci.orden)
         ORDER BY ci.orden`,
        [competenciaId, participacionId],
      );
    },

    async ejercicio(competenciaId: number, orden: number): Promise<EjercicioAsignado | undefined> {
      const [fila] = await bd.consultar<EjercicioAsignado>(
        `SELECT ci.orden, ci.item_id, m.codigo AS modalidad
         FROM competencia_item ci JOIN modalidad m ON m.id = ci.modalidad_id
         WHERE ci.competencia_id = $1 AND ci.orden = $2`,
        [competenciaId, orden],
      );
      return fila;
    },

    /** false si ese ejercicio ya habia sido respondido (la clave primaria lo impide). */
    async guardarRespuesta(nueva: NuevaRespuesta): Promise<boolean> {
      const insertadas = await bd.consultar(
        `INSERT INTO respuesta_competencia (participacion_id, orden, respuesta, resultado)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (participacion_id, orden) DO NOTHING
         RETURNING orden`,
        [
          nueva.participacionId,
          nueva.orden,
          nueva.respuesta?.slice(0, LARGO_MAXIMO_RESPUESTA) ?? null,
          nueva.resultado,
        ],
      );
      return insertadas.length > 0;
    },

    async conteo(participacionId: number): Promise<{ respondidas: number; aciertos: number }> {
      const [fila] = await bd.consultar<{ respondidas: number; aciertos: number }>(
        `SELECT count(*)::int AS respondidas,
                count(*) FILTER (WHERE es_acierto(resultado))::int AS aciertos
         FROM respuesta_competencia WHERE participacion_id = $1`,
        [participacionId],
      );
      return fila!;
    },

    async finalizar(participacionId: number): Promise<void> {
      await bd.consultar("UPDATE participacion SET finalizada_en = now() WHERE id = $1", [participacionId]);
    },
  };
}
