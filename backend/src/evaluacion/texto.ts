// Funciones puras para comparar textos en ingles.
// "Puras" = misma entrada, misma salida, sin tocar la base de datos: faciles de probar.

const CONTRACCIONES: Record<string, string> = {
  "i'm": "i am",
  "you're": "you are",
  "he's": "he is",
  "she's": "she is",
  "it's": "it is",
  "we're": "we are",
  "they're": "they are",
  "i've": "i have",
  "you've": "you have",
  "we've": "we have",
  "they've": "they have",
  "i'll": "i will",
  "you'll": "you will",
  "he'll": "he will",
  "she'll": "she will",
  "it'll": "it will",
  "we'll": "we will",
  "they'll": "they will",
  "i'd": "i would",
  "you'd": "you would",
  "he'd": "he would",
  "she'd": "she would",
  "we'd": "we would",
  "they'd": "they would",
  "don't": "do not",
  "doesn't": "does not",
  "didn't": "did not",
  "isn't": "is not",
  "aren't": "are not",
  "wasn't": "was not",
  "weren't": "were not",
  "haven't": "have not",
  "hasn't": "has not",
  "hadn't": "had not",
  "won't": "will not",
  "wouldn't": "would not",
  "can't": "can not",
  "couldn't": "could not",
  "shouldn't": "should not",
  "let's": "let us",
  "what's": "what is",
  "how's": "how is",
  "where's": "where is",
  "that's": "that is",
  "there's": "there is",
  "who's": "who is",
};

const UNIDADES = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
];
const DECENAS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

/** "20" -> "twenty", "8" -> "eight" (el microfono a veces escribe numeros). Hasta 99. */
export function numeroEnPalabras(numero: number): string {
  if (numero < 20) return UNIDADES[numero]!;
  const decena = DECENAS[Math.floor(numero / 10)]!;
  const unidad = numero % 10;
  return unidad === 0 ? decena : `${decena} ${UNIDADES[unidad]}`;
}

/**
 * Deja el texto listo para comparar:
 *   "I'm 20 years old!" -> "i am twenty years old"
 */
export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/\d+/g, (n) => (Number(n) < 100 ? ` ${numeroEnPalabras(Number(n))} ` : n))
    .replace(/[a-z]+'[a-z]+/g, (palabra) => CONTRACCIONES[palabra] ?? palabra)
    .replace(/\bcannot\b/g, "can not") // "cannot" no lleva apostrofo, pero es lo mismo que "can't"
    .replace(/'/g, "") // o'clock -> oclock, cousin's -> cousins
    .replace(/[^a-z]+/g, " ")
    .trim();
}

export function separarPalabras(texto: string): string[] {
  const limpio = normalizar(texto);
  return limpio === "" ? [] : limpio.split(" ");
}

/** Distancia de Levenshtein: cuantas letras cambiar, agregar o quitar. "run" -> "ran" = 1 */
export function distancia(a: string, b: string): number {
  let anterior = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const actual = [i];
    for (let j = 1; j <= b.length; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      actual.push(Math.min(anterior[j]! + 1, actual[j - 1]! + 1, anterior[j - 1]! + costo));
    }
    anterior = actual;
  }
  return anterior[b.length]!;
}

/**
 * "Esqueleto" del sonido: solo las consonantes que suenan.
 *   eat, eight, it, hate -> "t"      write, right -> "rt"
 */
export function claveDeSonido(palabra: string): string {
  return palabra
    .replace(/gh/g, "") // letras mudas: eiGHt, riGHt
    .replace(/^h/, "") // la h inicial casi no suena
    .replace(/^wr/, "r")
    .replace(/^kn/, "n")
    .replace(/ph/g, "f")
    .replace(/th/g, "t")
    .replace(/ch/g, "c")
    .replace(/[cq]/g, "k")
    .replace(/z/g, "s")
    .replace(/[aeiouyw]/g, "")
    .replace(/(.)\1+/g, "$1");
}

/** "plays", "played", "playing" -> "play" */
export function quitarTerminacion(palabra: string): string {
  return palabra.replace(/(ing|ed|es|s)$/, "");
}
