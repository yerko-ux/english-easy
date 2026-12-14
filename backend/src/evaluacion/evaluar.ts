import { claveDeSonido, distancia, normalizar, quitarTerminacion, separarPalabras } from "./texto.js";

export type Resultado = "perfecto" | "aceptable" | "incorrecto";

export interface Evaluacion {
  resultado: Resultado;
  mensaje: string;
  /** Palabras de la oracion que no se escucharon bien (solo pronunciacion). */
  palabrasFallidas?: string[];
}

/** Lo que la evaluacion necesita saber de un item (viene de la base de datos). */
export interface ItemEvaluable {
  textoEn: string;
  sinonimos: string[];
  suenaParecido: string[];
}

export function esAcierto(resultado: Resultado): boolean {
  return resultado !== "incorrecto";
}

// ---------------------------------------------------------------- ESCRITURA

/**
 * Palabra suelta: debe ser exacta (o un sinonimo aceptado).
 * Oracion: se tolera ~1 error de tipeo cada 12 letras -> "aceptable".
 * Mayusculas, signos de puntuacion y contracciones (I'm = I am) no importan.
 */
export function evaluarEscritura(respuesta: string, item: ItemEvaluable): Evaluacion {
  const escrito = normalizar(respuesta);
  if (escrito === "") {
    return { resultado: "incorrecto", mensaje: "Type an answer." };
  }

  const validas = [item.textoEn, ...item.sinonimos].map(normalizar);
  if (validas.includes(escrito)) {
    return { resultado: "perfecto", mensaje: "Correct!" };
  }

  const esOracion = separarPalabras(item.textoEn).length > 1;
  if (esOracion) {
    for (const valida of validas) {
      const tolerancia = Math.floor(valida.length / 12);
      if (distancia(escrito, valida) <= tolerancia) {
        return {
          resultado: "aceptable",
          mensaje: `Good! Just check the spelling: "${item.textoEn}"`,
        };
      }
    }
  }
  return { resultado: "incorrecto", mensaje: "Almost… check it and try again." };
}

// ------------------------------------------------------------ PRONUNCIACION

/** ¿Suena parecido una palabra oida a la esperada? (sin la lista del item) */
function seParece(oida: string, esperada: string): boolean {
  if (quitarTerminacion(oida) === esperada) return true;
  const tolerancia = esperada.length <= 4 ? 1 : 2;
  if (distancia(oida, esperada) <= tolerancia) return true;
  return claveDeSonido(oida) === claveDeSonido(esperada);
}

/** Item de UNA palabra: se revisa cada palabra oida y la frase junta ("lis ten"). */
function evaluarPalabra(transcripciones: string[], item: ItemEvaluable): Evaluacion {
  const objetivo = normalizar(item.textoEn);
  const parecidas = item.suenaParecido.map(normalizar);
  let mejor: Resultado = "incorrecto";

  for (const frase of transcripciones) {
    const candidatas = [...separarPalabras(frase), normalizar(frase).replace(/ /g, "")];
    for (const oida of candidatas) {
      if (oida === "") continue;
      if (oida === objetivo) return { resultado: "perfecto", mensaje: "Perfect pronunciation!" };
      if (parecidas.includes(oida) || seParece(oida, objetivo)) mejor = "aceptable";
    }
  }

  if (mejor === "aceptable") {
    return {
      resultado: "aceptable",
      mensaje: `Good! I heard "${transcripciones[0]}", very close to "${item.textoEn}".`,
    };
  }
  return { resultado: "incorrecto", mensaje: `I heard "${transcripciones[0]}". Listen and try again.` };
}

/**
 * Compara la oracion esperada con lo oido usando la "subsecuencia comun mas larga":
 * cuenta cuantas palabras esperadas aparecen, en orden, en lo que se dijo.
 */
function alinear(esperadas: string[], oidas: string[]) {
  const n = esperadas.length;
  const m = oidas.length;
  // tabla[i][j] = mejor puntaje usando esperadas[i..] y oidas[j..]
  const tabla = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  const puntaje = (e: string, o: string) => (e === o ? 2 : seParece(o, e) ? 1 : 0);

  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      const p = puntaje(esperadas[i]!, oidas[j]!);
      tabla[i]![j] = Math.max(tabla[i + 1]![j]!, tabla[i]![j + 1]!, p > 0 ? p + tabla[i + 1]![j + 1]! : 0);
    }
  }

  // Recorrer la tabla para saber que palabras coincidieron
  let exactas = 0;
  const coincidieron = new Array<boolean>(n).fill(false);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    const p = puntaje(esperadas[i]!, oidas[j]!);
    if (p > 0 && tabla[i]![j] === p + tabla[i + 1]![j + 1]!) {
      coincidieron[i] = true;
      if (p === 2) exactas++;
      i++;
      j++;
    } else if (tabla[i + 1]![j]! >= tabla[i]![j + 1]!) {
      i++;
    } else {
      j++;
    }
  }
  const aciertos = coincidieron.filter(Boolean).length;
  return { aciertos, exactas, coincidieron };
}

const PROPORCION_MINIMA = 0.75; // 3 de cada 4 palabras deben entenderse

function evaluarOracion(transcripciones: string[], item: ItemEvaluable): Evaluacion {
  const esperadas = separarPalabras(item.textoEn);
  let mejor = { aciertos: -1, exactas: 0, coincidieron: [] as boolean[], frase: "" };

  for (const frase of transcripciones) {
    const resultado = alinear(esperadas, separarPalabras(frase));
    if (resultado.aciertos > mejor.aciertos) mejor = { ...resultado, frase };
  }

  const palabrasFallidas = esperadas.filter((_, k) => !mejor.coincidieron[k]);
  if (mejor.exactas === esperadas.length) {
    return { resultado: "perfecto", mensaje: "Perfect pronunciation!" };
  }
  if (mejor.aciertos / esperadas.length >= PROPORCION_MINIMA) {
    return {
      resultado: "aceptable",
      mensaje: palabrasFallidas.length ? "Good! Practice these words a little more:" : "Good! That was almost perfect.",
      palabrasFallidas,
    };
  }
  return {
    resultado: "incorrecto",
    mensaje: `I heard "${mejor.frase}". Try again, more slowly.`,
    palabrasFallidas,
  };
}

/** transcripciones = lo que entendio el microfono (varias opciones, de la mas probable a la menos). */
export function evaluarPronunciacion(transcripciones: string[], item: ItemEvaluable): Evaluacion {
  const utiles = transcripciones.map((t) => t.trim()).filter((t) => t !== "");
  if (utiles.length === 0) {
    return { resultado: "incorrecto", mensaje: "I couldn't hear you. Get closer to the microphone and try again." };
  }
  const esPalabraSuelta = separarPalabras(item.textoEn).length === 1;
  return esPalabraSuelta ? evaluarPalabra(utiles, item) : evaluarOracion(utiles, item);
}
