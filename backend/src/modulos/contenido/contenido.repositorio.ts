import type { BaseDatos } from "../../bd/baseDatos.js";
import { ErrorHttp } from "../../errores.js";

export type CodigoModalidad = "escritura" | "pronunciacion" | "listening";
export const MODALIDADES: CodigoModalidad[] = ["escritura", "pronunciacion", "listening"];

export interface Catalogo {
  id: number;
  codigo: string;
  nombre: string;
}

export interface Item {
  id: number;
  categoriaId: number;
  nivelId: number;
  orden: number;
  categoriaCodigo: string;
  textoEn: string;
  textoEs: string;
  preguntaEn: string | null;
  preguntaEs: string | null;
  pronunciacion: string | null;
  imagen: string | null;
  emoji: string | null;
  sinonimos: string[];
  suenaParecido: string[];
}

// Columnas del item con alias en camelCase + sus alternativas agrupadas en arreglos
const SELECT_ITEM = `
  SELECT i.id, i.categoria_id AS "categoriaId", i.nivel_id AS "nivelId", i.orden,
         c.codigo AS "categoriaCodigo",
         i.texto_en AS "textoEn", i.texto_es AS "textoEs",
         i.pregunta_en AS "preguntaEn", i.pregunta_es AS "preguntaEs",
         i.pronunciacion, i.imagen, i.emoji,
         coalesce(array_agg(a.texto) FILTER (WHERE a.tipo = 'sinonimo'), '{}')       AS sinonimos,
         coalesce(array_agg(a.texto) FILTER (WHERE a.tipo = 'suena_parecido'), '{}') AS "suenaParecido"
  FROM item i
  JOIN categoria c                   ON c.id = i.categoria_id
  LEFT JOIN respuesta_alternativa a  ON a.item_id = i.id`;

export function crearRepositorioContenido(bd: BaseDatos) {
  async function buscarPorCodigo(tabla: "categoria" | "nivel" | "modalidad", codigo: string, nombre: string) {
    // El nombre de la tabla viene de una lista fija (no del usuario): es seguro interpolarlo
    const [fila] = await bd.consultar<Catalogo>(`SELECT id, codigo, nombre FROM ${tabla} WHERE codigo = $1`, [codigo]);
    if (!fila) throw new ErrorHttp(404, `${nombre} "${codigo}" does not exist.`);
    return fila;
  }

  return {
    categoria: (codigo: string) => buscarPorCodigo("categoria", codigo, "Category"),
    nivel: (codigo: string) => buscarPorCodigo("nivel", codigo, "Level"),
    modalidad: (codigo: string) => buscarPorCodigo("modalidad", codigo, "Practice mode"),

    /** Lanza 400 si la categoria no esta disponible o no practica esa modalidad. */
    async verificarModalidad(categoriaId: number, modalidadId: number): Promise<void> {
      const filas = await bd.consultar(
        `SELECT 1
         FROM categoria_modalidad cm
         JOIN categoria c ON c.id = cm.categoria_id
         WHERE cm.categoria_id = $1 AND cm.modalidad_id = $2 AND c.disponible`,
        [categoriaId, modalidadId],
      );
      if (filas.length === 0) {
        throw new ErrorHttp(400, "This category doesn't have that practice mode.");
      }
    },

    listarItems(categoriaId: number, nivelId: number): Promise<Item[]> {
      return bd.consultar<Item>(
        `${SELECT_ITEM}
         WHERE i.categoria_id = $1 AND i.nivel_id = $2
         GROUP BY i.id, c.codigo
         ORDER BY i.orden`,
        [categoriaId, nivelId],
      );
    },

    async obtenerItem(itemId: number): Promise<Item> {
      const [item] = await bd.consultar<Item>(`${SELECT_ITEM} WHERE i.id = $1 GROUP BY i.id, c.codigo`, [itemId]);
      if (!item) throw new ErrorHttp(404, "Exercise not found.");
      return item;
    },
  };
}

export type RepositorioContenido = ReturnType<typeof crearRepositorioContenido>;
