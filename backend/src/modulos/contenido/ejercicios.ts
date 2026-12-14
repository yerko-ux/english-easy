import { evaluarEscritura, evaluarPronunciacion, type Evaluacion } from "../../evaluacion/evaluar.js";
import type { CodigoModalidad, Item } from "./contenido.repositorio.js";

/**
 * Lo que se envia al navegador para mostrar un ejercicio.
 * IMPORTANTE: no incluye la respuesta esperada de escritura (asi no se puede hacer trampa
 * mirando lo que llega del servidor).
 */
export interface Ejercicio {
  itemId: number;
  modalidad: CodigoModalidad;
  imagen: string | null;
  emoji: string | null;
  /** Solo en "Preguntas y respuestas" */
  pregunta: { en: string } | null;
  /** Optional English prompt. */
  enunciado: string | null;
  /** English text used for pronunciation, dictation, or listening. */
  textoEn: string | null;
  /** Listening: opciones para elegir */
  opciones: string[] | null;
}

export interface EntradaRespuesta {
  respuesta?: string;
  transcripciones?: string[];
}

const esPregunta = (item: Item) => item.preguntaEn !== null;

/** Listening always asks the learner to identify an English response or phrase. */
function respuestaListening(item: Item): string {
  return item.textoEn;
}

/** Mezcla un arreglo (algoritmo de Fisher-Yates). */
export function mezclar<T>(lista: T[]): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j]!, copia[i]!];
  }
  return copia;
}

/**
 * Arma el ejercicio que ve el estudiante.
 * `grupo` = todos los items de la misma categoria y nivel (ya leidos de la base):
 * de ahi salen las opciones falsas de Listening SIN hacer una consulta por ejercicio.
 */
export function construirEjercicio(item: Item, modalidad: CodigoModalidad, grupo: Item[]): Ejercicio {
  const ejercicio: Ejercicio = {
    itemId: item.id,
    modalidad,
    imagen: item.imagen,
    emoji: item.emoji,
    pregunta: item.preguntaEn ? { en: item.preguntaEn } : null,
    enunciado: null,
    textoEn: null,
    opciones: null,
  };

  if (modalidad === "escritura") {
    ejercicio.enunciado = null;
    ejercicio.textoEn = item.textoEn;
  } else if (modalidad === "pronunciacion") {
    ejercicio.textoEn = item.textoEn;
  } else {
    const correcta = respuestaListening(item);
    const otrasDelGrupo = new Set(grupo.map(respuestaListening).filter((texto) => texto !== correcta));
    const falsas = mezclar([...otrasDelGrupo]);
    ejercicio.textoEn = esPregunta(item) ? item.preguntaEn : item.textoEn;
    ejercicio.opciones = mezclar([correcta, ...falsas.slice(0, 3)]);
    if (esPregunta(item)) ejercicio.pregunta = null; // la pregunta se ESCUCHA, no se lee
  }
  return ejercicio;
}

export function evaluarRespuesta(item: Item, modalidad: CodigoModalidad, entrada: EntradaRespuesta): Evaluacion {
  if (modalidad === "escritura") {
    return evaluarEscritura(entrada.respuesta ?? "", item);
  }
  if (modalidad === "pronunciacion") {
    return evaluarPronunciacion(entrada.transcripciones ?? [], item);
  }
  return entrada.respuesta === respuestaListening(item)
    ? { resultado: "perfecto", mensaje: "Correct! You understood it." }
    : { resultado: "incorrecto", mensaje: "Not that one. Listen again." };
}

/** Correct English response for the selected practice mode. */
export function respuestaCorrecta(item: Item, modalidad: CodigoModalidad): string {
  return modalidad === "listening" ? respuestaListening(item) : item.textoEn;
}

/** Texto de ayuda del boton "Pista". */
export function pistaPara(item: Item, modalidad: CodigoModalidad): string {
  const palabras = item.textoEn.replace(/[.,!?]/g, "").split(/\s+/);
  if (modalidad === "listening") {
    return `Listen carefully and identify the exact English phrase.`;
  }
  if (modalidad === "pronunciacion") {
    return "Listen with 🐢 (slow) and repeat the English word carefully.";
  }
  if (palabras.length === 1) {
    return `Starts with “${item.textoEn[0]}” (${item.textoEn.length} letters).`;
  }
  return `Starts with “${palabras.slice(0, 2).join(" ")}…” (${palabras.length} words).`;
}
