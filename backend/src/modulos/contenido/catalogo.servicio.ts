import type { BaseDatos } from "../../bd/baseDatos.js";
import { crearRepositorioCatalogo, type FilaNivel, type FilaProgreso } from "./catalogo.repositorio.js";

/** { escritura: 3, pronunciacion: 0, listening: 1 } para un nivel de una categoria. */
function dominadosPorModalidad(
  categoriaId: number,
  nivel: FilaNivel,
  modalidades: string[],
  progreso: FilaProgreso[],
): Record<string, number> {
  return Object.fromEntries(
    modalidades.map((modalidad) => [
      modalidad,
      progreso.find((p) => p.categoria_id === categoriaId && p.nivel === nivel.codigo && p.modalidad === modalidad)
        ?.dominados ?? 0,
    ]),
  );
}

export function crearServicioCatalogo(bd: BaseDatos) {
  const repositorio = crearRepositorioCatalogo(bd);

  return {
    /** Las 5 opciones principales con sus niveles y el progreso del usuario. */
    async catalogoPara(usuarioId: number) {
      const [categorias, niveles, progreso] = await Promise.all([
        repositorio.categoriasConModalidades(),
        repositorio.nivelesConTotales(),
        repositorio.progresoDe(usuarioId),
      ]);

      return categorias.map(({ id, ...categoria }) => ({
        ...categoria,
        niveles: niveles
          .filter((nivel) => nivel.categoria_id === id)
          .map((nivel) => ({
            codigo: nivel.codigo,
            nombre: nivel.nombre,
            total: nivel.total,
            dominados: dominadosPorModalidad(id, nivel, categoria.modalidades, progreso),
          })),
      }));
    },
  };
}
