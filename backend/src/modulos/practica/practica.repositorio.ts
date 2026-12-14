import type { BaseDatos } from "../../bd/baseDatos.js";

// Todo el SQL del modulo de practica vive aqui (el servicio no conoce SQL).

export type ResultadoIntento = "perfecto" | "aceptable" | "incorrecto" | "revelado";

export interface NuevoIntento {
  usuarioId: number;
  itemId: number;
  modalidadId: number;
  respuesta: string | null;
  resultado: ResultadoIntento;
}

export interface FiltroLeccion {
  usuarioId: number;
  modalidadId: number;
  categoriaId: number;
  nivelId: number;
}

const LARGO_MAXIMO_RESPUESTA = 300; // igual que la columna intento.respuesta

export function crearRepositorioPractica(bd: BaseDatos) {
  return {
    async registrarIntento(intento: NuevoIntento): Promise<void> {
      await bd.consultar(
        `INSERT INTO intento (usuario_id, item_id, modalidad_id, respuesta, resultado)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          intento.usuarioId,
          intento.itemId,
          intento.modalidadId,
          intento.respuesta?.slice(0, LARGO_MAXIMO_RESPUESTA) ?? null,
          intento.resultado,
        ],
      );
    },

    /** Ids de los items que el usuario ya respondio bien en esa leccion. */
    async itemsDominados(filtro: FiltroLeccion): Promise<number[]> {
      const filas = await bd.consultar<{ item_id: number }>(
        `SELECT DISTINCT i.item_id
         FROM intento i
         JOIN item it ON it.id = i.item_id
         WHERE i.usuario_id = $1 AND i.modalidad_id = $2
           AND it.categoria_id = $3 AND it.nivel_id = $4
           AND es_acierto(i.resultado)`,
        [filtro.usuarioId, filtro.modalidadId, filtro.categoriaId, filtro.nivelId],
      );
      return filas.map((fila) => fila.item_id);
    },
  };
}
