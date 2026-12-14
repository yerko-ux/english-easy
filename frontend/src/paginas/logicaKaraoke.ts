import type { CancionKaraoke, EstrofaKaraoke } from "./datosKaraoke";
import { TIEMPOS_KARAOKE } from "./tiemposKaraoke";

export type Dificultad = "basic" | "intermediate" | "advanced";

export interface MarcaLetra {
  inicio: number;
  fin: number;
  texto: string;
  estrofa: number;
  linea: number;
  /** End of the likely vocal phrase, excluding extended instrumental gaps. */
  finVoz: number;
}

const limite = (valor: number, min: number, max: number) => Math.min(max, Math.max(min, valor));

// Prefer recorded start-time cues, rather than distributing a whole verse based
// on its word count. For personal songs (without timing cues), keep a fallback.
export function crearMarcas(cancion: CancionKaraoke, desplazamiento = 0): MarcaLetra[] {
  const tiempos = TIEMPOS_KARAOKE[cancion.id];
  const marcas: MarcaLetra[] = [];
  cancion.estrofas.forEach((estrofa, indiceEstrofa) => {
    const siguiente = cancion.estrofas[indiceEstrofa + 1];
    const inicios = tiempos?.[indiceEstrofa];
    const inicio = estrofa.inicio;
    const fin = siguiente?.inicio ?? cancion.duracion;
    const pesos = estrofa.lineas.map((linea) => Math.max(2, linea.split(/\s+/).length));
    const total = pesos.reduce((a, b) => a + b, 0);
    let acumulado = 0;
    estrofa.lineas.forEach((texto, linea) => {
      // Shorter provided recordings sometimes stop before the published outro.
      // Never squeeze an unplayed final lyric into the last split second.
      if (inicios?.[linea] !== undefined && inicios[linea]! >= cancion.duracion) return;
      const sugerido = inicio + ((fin - inicio) * acumulado) / total;
      acumulado += pesos[linea]!;
      const comienza = limite((inicios?.[linea] ?? sugerido) + desplazamiento, 0, cancion.duracion);
      marcas.push({ inicio: comienza, fin: cancion.duracion, finVoz: cancion.duracion, texto, estrofa: indiceEstrofa, linea });
    });
  });
  marcas.sort((a, b) => a.inicio - b.inicio);
  for (let i = 0; i < marcas.length; i++) {
    const marca = marcas[i]!;
    const siguiente = marcas[i + 1];
    marca.fin = siguiente?.inicio ?? cancion.duracion;
    const cantidadPalabras = marca.texto.trim().split(/\s+/).length;
    // Keep the last word visible until the next line starts. Only the animated
    // word highlight stops during a long instrumental pause.
    marca.finVoz = Math.min(marca.fin, marca.inicio + Math.max(1.4, 0.65 + cantidadPalabras * 0.58));
  }
  return marcas;
}

export interface PalabraKaraoke {
  texto: string;
  estado: "pending" | "active" | "done";
}

// Approximate per-word position inside the more reliable line time window.
// Longer multisyllabic words receive slightly more time than short words.
export function palabrasResaltadas(marca: MarcaLetra, tiempo: number): PalabraKaraoke[] {
  const palabras = marca.texto.match(/\S+/g) ?? [];
  const duracion = Math.max(0.2, marca.finVoz - marca.inicio);
  const ponderaciones = palabras.map((palabra) => Math.max(1, (palabra.match(/[aeiouy]+/gi) ?? []).length) ** 0.75);
  const pesoTotal = ponderaciones.reduce((a, b) => a + b, 0) || 1;
  const recorrido = limite((tiempo - marca.inicio) / duracion, 0, 1) * pesoTotal;
  let acumulado = 0;
  return palabras.map((texto, i) => {
    const empieza = acumulado;
    acumulado += ponderaciones[i]!;
    return { texto, estado: recorrido >= acumulado ? "done" : recorrido >= empieza && tiempo >= marca.inicio ? "active" : "pending" };
  });
}

export function marcaActual(marcas: MarcaLetra[], tiempo: number): number {
  let resultado = -1;
  for (let i = 0; i < marcas.length; i++) {
    if (tiempo < marcas[i]!.inicio) break;
    resultado = i;
  }
  return resultado;
}

function letraVisible(nivel: Dificultad, activa?: MarcaLetra, estrofa?: EstrofaKaraoke): string {
  if (nivel === "basic") return activa?.texto ?? "";
  if (nivel === "intermediate") return estrofa?.lineas.join("\n") ?? "";
  return "";
}

export function textoParaNivel(cancion: CancionKaraoke, marcas: MarcaLetra[], tiempo: number, nivel: Dificultad) {
  const indice = marcaActual(marcas, tiempo);
  const activa = marcas[indice];
  const estrofa = cancion.estrofas[activa?.estrofa ?? -1];
  return {
    indice,
    texto: letraVisible(nivel, activa, estrofa),
    siguiente: marcas[indice + 1]?.texto ?? "",
    etiqueta: estrofa?.nombre ?? "Instrumental intro",
  };
}

export function cancionPersonalizada(datos: {
  titulo: string; letra: string; audio: string;
  duracion: number; bpm: number; intro: number;
}): CancionKaraoke {
  const { titulo, letra, audio, duracion, bpm, intro } = datos;
  const partes = letra.trim().split(/\n\s*\n/).map((parte) => parte.split(/\n/).map((linea) => linea.trim()).filter(Boolean)).filter((parte) => parte.length);
  const estrofas: EstrofaKaraoke[] = partes.map((lineas, indice) => ({
    nombre: `Part ${indice + 1}`,
    inicio: intro + ((Math.max(intro, duracion - 1) - intro) * indice) / Math.max(1, partes.length),
    lineas,
  }));
  return { id: "custom", titulo, artista: "Your song", audio, duracion, bpm, estrofas };
}

export function porcentajeLetra(esperado: string, reconocido: string): number {
  const normalizar = (texto: string) => texto.toLowerCase().replace(/[^a-z0-9' ]/g, " ").split(/\s+/).filter(Boolean);
  const a = normalizar(esperado);
  const b = normalizar(reconocido);
  if (!a.length || !b.length) return 0;
  let anterior = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const actual = [i];
    for (let j = 1; j <= b.length; j++) {
      actual[j] = Math.min(actual[j - 1]! + 1, anterior[j]! + 1, anterior[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    anterior = actual;
  }
  return limite(Math.round((1 - anterior[b.length]! / a.length) * 100), 0, 100);
}

export function formatoTiempo(tiempo: number): string {
  const segundos = Math.floor(Math.max(0, tiempo));
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")}`;
}
