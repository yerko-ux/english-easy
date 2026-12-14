import type { BaseDatos } from "../../bd/baseDatos.js";
import { esAcierto, type Evaluacion } from "../../evaluacion/evaluar.js";
import { crearRepositorioContenido, type CodigoModalidad } from "../contenido/contenido.repositorio.js";
import {
  construirEjercicio,
  evaluarRespuesta,
  pistaPara,
  respuestaCorrecta,
  type EntradaRespuesta,
} from "../contenido/ejercicios.js";
import { crearRepositorioPractica } from "./practica.repositorio.js";

export interface PedidoLeccion {
  usuarioId: number;
  categoria: string;
  nivel: string;
  modalidad: CodigoModalidad;
}

export function crearServicioPractica(bd: BaseDatos) {
  const contenido = crearRepositorioContenido(bd);
  const practica = crearRepositorioPractica(bd);

  /** Busca el item y verifica que su categoria permita la modalidad. */
  async function itemParaModalidad(itemId: number, codigoModalidad: CodigoModalidad) {
    const item = await contenido.obtenerItem(itemId);
    const modalidad = await contenido.modalidad(codigoModalidad);
    await contenido.verificarModalidad(item.categoriaId, modalidad.id);
    return { item, modalidad };
  }

  return {
    /** Ejercicios de una leccion + cuales ya domina el usuario. */
    async leccion(pedido: PedidoLeccion) {
      const categoria = await contenido.categoria(pedido.categoria);
      const nivel = await contenido.nivel(pedido.nivel);
      const modalidad = await contenido.modalidad(pedido.modalidad);
      await contenido.verificarModalidad(categoria.id, modalidad.id);

      // Una sola consulta para toda la leccion (sin consultas extra por ejercicio)
      const items = await contenido.listarItems(categoria.id, nivel.id);
      const ejercicios = items.map((item) => construirEjercicio(item, pedido.modalidad, items));
      const dominados = await practica.itemsDominados({
        usuarioId: pedido.usuarioId,
        modalidadId: modalidad.id,
        categoriaId: categoria.id,
        nivelId: nivel.id,
      });

      return { categoria, nivel, modalidad, ejercicios, dominados };
    },

    async responder(
      usuarioId: number,
      itemId: number,
      codigoModalidad: CodigoModalidad,
      entrada: EntradaRespuesta,
    ): Promise<Evaluacion & { respuestaCorrecta: string | null }> {
      const { item, modalidad } = await itemParaModalidad(itemId, codigoModalidad);
      const evaluacion = evaluarRespuesta(item, codigoModalidad, entrada);
      await practica.registrarIntento({
        usuarioId,
        itemId: item.id,
        modalidadId: modalidad.id,
        respuesta: entrada.respuesta ?? entrada.transcripciones?.[0] ?? null,
        resultado: evaluacion.resultado,
      });
      return {
        ...evaluacion,
        // la respuesta correcta solo se revela si acerto (para que pueda compararla)
        respuestaCorrecta: esAcierto(evaluacion.resultado) ? respuestaCorrecta(item, codigoModalidad) : null,
      };
    },

    async pista(itemId: number, codigoModalidad: CodigoModalidad) {
      const { item } = await itemParaModalidad(itemId, codigoModalidad);
      return { pista: pistaPara(item, codigoModalidad) };
    },

    /** "Mostrar respuesta": se registra como 'revelado' (no cuenta como acierto). */
    async revelar(usuarioId: number, itemId: number, codigoModalidad: CodigoModalidad) {
      const { item, modalidad } = await itemParaModalidad(itemId, codigoModalidad);
      await practica.registrarIntento({
        usuarioId,
        itemId: item.id,
        modalidadId: modalidad.id,
        respuesta: null,
        resultado: "revelado",
      });
      return { respuesta: respuestaCorrecta(item, codigoModalidad) };
    },
  };
}
