import type { BaseDatos } from "../../bd/baseDatos.js";

// SQL de la pantalla de inicio: categorias, niveles y progreso del usuario.

export interface FilaCategoria {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  icono: string;
  disponible: boolean;
  modalidades: string[];
}

export interface FilaNivel {
  categoria_id: number;
  codigo: string;
  nombre: string;
  total: number;
}

export interface FilaProgreso {
  categoria_id: number;
  nivel: string;
  modalidad: string;
  dominados: number;
}

export function crearRepositorioCatalogo(bd: BaseDatos) {
  return {
    categoriasConModalidades(): Promise<FilaCategoria[]> {
      return bd.consultar<FilaCategoria>(`
        SELECT c.id, c.codigo, c.nombre, c.descripcion, c.icono, c.disponible,
               array_agg(m.codigo ORDER BY m.id) AS modalidades
        FROM categoria c
        JOIN categoria_modalidad cm ON cm.categoria_id = c.id
        JOIN modalidad m            ON m.id = cm.modalidad_id
        GROUP BY c.id
        ORDER BY c.orden`);
    },

    /** Cada categoria con cada nivel y su cantidad de items (incluye niveles vacios). */
    nivelesConTotales(): Promise<FilaNivel[]> {
      return bd.consultar<FilaNivel>(`
        SELECT c.id AS categoria_id, n.codigo, n.nombre, count(i.id)::int AS total
        FROM categoria c
        CROSS JOIN nivel n
        LEFT JOIN item i ON i.categoria_id = c.id AND i.nivel_id = n.id
        GROUP BY c.id, n.id
        ORDER BY n.orden`);
    },

    progresoDe(usuarioId: number): Promise<FilaProgreso[]> {
      return bd.consultar<FilaProgreso>(
        `SELECT p.categoria_id, n.codigo AS nivel, m.codigo AS modalidad, p.dominados
         FROM v_progreso p
         JOIN nivel n     ON n.id = p.nivel_id
         JOIN modalidad m ON m.id = p.modalidad_id
         WHERE p.usuario_id = $1`,
        [usuarioId],
      );
    },
  };
}
