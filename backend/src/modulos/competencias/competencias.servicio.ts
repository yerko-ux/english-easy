import type { BaseDatos } from "../../bd/baseDatos.js";
import { ErrorHttp, esViolacionUnica } from "../../errores.js";
import { esAcierto } from "../../evaluacion/evaluar.js";
import { crearRepositorioContenido } from "../contenido/contenido.repositorio.js";
import {
  construirEjercicio,
  evaluarRespuesta,
  mezclar,
  respuestaCorrecta,
  type EntradaRespuesta,
} from "../contenido/ejercicios.js";
import { crearRepositorioCompetencias, type FilaCompetencia } from "./competencias.repositorio.js";
import { estadoDe, generarCodigo, modalidadSegunModo, type Modo } from "./competencias.reglas.js";

const INTENTOS_PARA_GENERAR_CODIGO = 5;

export interface PedidoCompetencia {
  categoria: string;
  nivel: string;
  modo: Modo;
  cantidad: number;
}

export function crearServicioCompetencias(bd: BaseDatos) {
  const contenido = crearRepositorioContenido(bd);
  const competencias = crearRepositorioCompetencias(bd);

  async function buscar(codigo: string): Promise<FilaCompetencia> {
    const competencia = await competencias.buscarPorCodigo(codigo);
    if (!competencia) throw new ErrorHttp(404, `There is no competition with the code ${codigo}.`);
    return competencia;
  }

  return {
    async crear(usuarioId: number, pedido: PedidoCompetencia): Promise<{ codigo: string }> {
      const categoria = await contenido.categoria(pedido.categoria);
      const nivel = await contenido.nivel(pedido.nivel);
      const idsModalidad = {
        escritura: (await contenido.modalidad("escritura")).id,
        pronunciacion: (await contenido.modalidad("pronunciacion")).id,
      };
      for (const modalidadId of Object.values(idsModalidad)) {
        await contenido.verificarModalidad(categoria.id, modalidadId);
      }

      const items = mezclar(await contenido.listarItems(categoria.id, nivel.id)).slice(0, pedido.cantidad);
      if (items.length === 0) throw new ErrorHttp(400, "This level has no exercises yet.");

      // El codigo es aleatorio: si choca con uno existente (UNIQUE), se intenta con otro
      for (let intento = 1; intento <= INTENTOS_PARA_GENERAR_CODIGO; intento++) {
        const codigo = generarCodigo();
        try {
          // Transaccion: o se guarda la competencia con TODOS sus ejercicios, o nada
          await bd.transaccion(async (tx) => {
            const repositorio = crearRepositorioCompetencias(tx);
            const competenciaId = await repositorio.crear({
              codigo,
              creadorId: usuarioId,
              categoriaId: categoria.id,
              nivelId: nivel.id,
              modo: pedido.modo,
            });
            for (const [indice, item] of items.entries()) {
              const orden = indice + 1;
              await repositorio.agregarEjercicio(
                competenciaId,
                orden,
                item.id,
                idsModalidad[modalidadSegunModo(pedido.modo, orden)],
              );
            }
          });
          return { codigo };
        } catch (error) {
          if (!esViolacionUnica(error)) throw error;
        }
      }
      throw new ErrorHttp(500, "Couldn't create a code. Please try again.");
    },

    listar(usuarioId: number) {
      return competencias.listarDelUsuario(usuarioId);
    },

    async detalle(codigo: string, usuarioId: number) {
      const competencia = await buscar(codigo);
      const participacion = await competencias.participacion(competencia.id, usuarioId);
      return {
        codigo: competencia.codigo,
        modo: competencia.modo,
        categoria: competencia.categoria,
        nivel: competencia.nivel,
        creador: competencia.creador,
        total: competencia.total,
        miEstado: estadoDe(participacion),
        ranking: await competencias.ranking(competencia.id),
      };
    },

    /** Empieza (o retoma) la competencia: devuelve los ejercicios que faltan responder. */
    async iniciar(codigo: string, usuarioId: number) {
      const competencia = await buscar(codigo);
      await competencias.unirse(competencia.id, usuarioId);
      const participacion = (await competencias.participacion(competencia.id, usuarioId))!;
      if (participacion.finalizada_en) {
        throw new ErrorHttp(409, "You already played this competition. Check the ranking.");
      }

      const pendientes = await competencias.ejerciciosPendientes(competencia.id, participacion.id);
      // Todos los items son de la misma categoria y nivel: se leen con UNA consulta
      // y se buscan en memoria (sin una consulta por ejercicio)
      const grupo = await contenido.listarItems(competencia.categoria_id, competencia.nivel_id);
      const porId = new Map(grupo.map((item) => [item.id, item]));
      const ejercicios = pendientes.map((pendiente) => ({
        orden: pendiente.orden,
        ...construirEjercicio(porId.get(pendiente.item_id)!, pendiente.modalidad, grupo),
      }));
      return { total: competencia.total, respondidas: competencia.total - pendientes.length, ejercicios };
    },

    /** Responde un ejercicio. Cada uno se responde UNA vez (lo garantiza la clave primaria). */
    async responder(codigo: string, usuarioId: number, orden: number, entrada: EntradaRespuesta) {
      const competencia = await buscar(codigo);

      return bd.transaccion(async (tx) => {
        // Dentro de la transaccion todo usa `tx`, no la conexion general
        const repositorio = crearRepositorioCompetencias(tx);
        const participacion = await repositorio.participacion(competencia.id, usuarioId);
        if (!participacion) throw new ErrorHttp(409, "Start the competition first.");
        if (participacion.finalizada_en) throw new ErrorHttp(409, "You already finished this competition.");

        const ejercicio = await repositorio.ejercicio(competencia.id, orden);
        if (!ejercicio) throw new ErrorHttp(404, "That exercise is not part of this competition.");

        const item = await crearRepositorioContenido(tx).obtenerItem(ejercicio.item_id);
        const evaluacion = evaluarRespuesta(item, ejercicio.modalidad, entrada);
        const guardada = await repositorio.guardarRespuesta({
          participacionId: participacion.id,
          orden,
          respuesta: entrada.respuesta ?? entrada.transcripciones?.[0] ?? null,
          resultado: evaluacion.resultado,
        });
        if (!guardada) throw new ErrorHttp(409, "That exercise was already answered.");

        const { respondidas, aciertos } = await repositorio.conteo(participacion.id);
        const terminado = respondidas >= competencia.total;
        if (terminado) await repositorio.finalizar(participacion.id);

        return {
          ...evaluacion,
          acierto: esAcierto(evaluacion.resultado),
          // en competencia no hay segundo intento: siempre se muestra la respuesta correcta
          respuestaCorrecta: respuestaCorrecta(item, ejercicio.modalidad),
          respondidas,
          aciertos,
          total: competencia.total,
          terminado,
        };
      });
    },
  };
}
