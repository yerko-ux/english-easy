import type { CodigoModalidad, Modo } from "../api/tipos";

export const INFO_MODALIDAD: Record<CodigoModalidad, { icono: string; nombre: string; descripcion: string }> = {
  escritura: { icono: "✏️", nombre: "Writing", descripcion: "Write in English what you see." },
  pronunciacion: { icono: "🎤", nombre: "Pronunciation", descripcion: "Read out loud and the microphone checks you." },
  listening: { icono: "🎧", nombre: "Listening", descripcion: "Listen and choose what it means." },
};

export const NOMBRE_MODO: Record<Modo, string> = {
  escrito: "✏️ Written",
  oral: "🎤 Oral",
  mixto: "🔀 Mixed",
};

/** 83500 ms -> "1:23" */
export function formatearTiempo(milisegundos: number | null): string {
  if (milisegundos === null) return "—";
  const segundos = Math.round(milisegundos / 1000);
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")}`;
}

export function medalla(puesto: number): string {
  return ["🥇", "🥈", "🥉"][puesto - 1] ?? `${puesto}.`;
}
