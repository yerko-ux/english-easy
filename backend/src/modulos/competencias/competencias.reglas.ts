import { randomInt } from "node:crypto";

// Reglas puras de las competencias (sin base de datos: faciles de probar).

export type Modo = "escrito" | "oral" | "mixto";
export const MODOS: Modo[] = ["escrito", "oral", "mixto"];

export const LARGO_CODIGO = 6;
// Sin letras que se confunden al dictar el codigo (O/0, I/1)
const ALFABETO_CODIGO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generarCodigo(): string {
  let codigo = "";
  for (let i = 0; i < LARGO_CODIGO; i++) codigo += ALFABETO_CODIGO[randomInt(ALFABETO_CODIGO.length)];
  return codigo;
}

/** Que se practica en el ejercicio numero `orden` segun el modo de la competencia. */
export function modalidadSegunModo(modo: Modo, orden: number): "escritura" | "pronunciacion" {
  if (modo === "escrito") return "escritura";
  if (modo === "oral") return "pronunciacion";
  return orden % 2 === 1 ? "escritura" : "pronunciacion"; // mixto: alterna
}

export type EstadoParticipacion = "sin-jugar" | "jugando" | "terminado";

export function estadoDe(participacion: { finalizada_en: Date | null } | null): EstadoParticipacion {
  if (!participacion) return "sin-jugar";
  return participacion.finalizada_en ? "terminado" : "jugando";
}
