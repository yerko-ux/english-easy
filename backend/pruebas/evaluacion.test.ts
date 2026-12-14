import { describe, expect, it } from "vitest";
import { evaluarEscritura, evaluarPronunciacion, type ItemEvaluable } from "../src/evaluacion/evaluar.js";
import { claveDeSonido, distancia, normalizar } from "../src/evaluacion/texto.js";

const item = (textoEn: string, sinonimos: string[] = [], suenaParecido: string[] = []): ItemEvaluable => ({
  textoEn,
  sinonimos,
  suenaParecido,
});

describe("normalizar", () => {
  it("ignora mayusculas y signos de puntuacion", () => {
    expect(normalizar("  Hello,   World!! ")).toBe("hello world");
  });
  it("expande contracciones para que I'm y I am sean iguales", () => {
    expect(normalizar("I'm sorry")).toBe(normalizar("I am sorry"));
    expect(normalizar("I can't")).toBe(normalizar("I cannot"));
    expect(normalizar("I don’t know")).toBe("i do not know"); // apostrofo tipografico
  });
  it("convierte numeros a palabras", () => {
    expect(normalizar("I am 20 years old")).toBe("i am twenty years old");
    expect(normalizar("8")).toBe("eight");
    expect(normalizar("42")).toBe("forty two");
  });
});

describe("funciones de comparacion", () => {
  it("distancia de Levenshtein", () => {
    expect(distancia("run", "ran")).toBe(1);
    expect(distancia("practice", "practise")).toBe(1);
    expect(distancia("", "abc")).toBe(3);
  });
  it("clave de sonido agrupa palabras que suenan igual", () => {
    expect(claveDeSonido("eat")).toBe(claveDeSonido("eight"));
    expect(claveDeSonido("write")).toBe(claveDeSonido("right"));
    expect(claveDeSonido("call")).not.toBe(claveDeSonido("cat"));
  });
});

describe("evaluarEscritura", () => {
  it("palabra exacta -> perfecto, sin importar mayusculas", () => {
    expect(evaluarEscritura("PLAY", item("play")).resultado).toBe("perfecto");
  });
  it("acepta sinonimos registrados en la base", () => {
    expect(evaluarEscritura("hear", item("listen", ["hear"])).resultado).toBe("perfecto");
  });
  it("una palabra con error de letra es incorrecta (se practica ortografia)", () => {
    expect(evaluarEscritura("plai", item("play")).resultado).toBe("incorrecto");
  });
  it("oracion con un error de tipeo -> aceptable", () => {
    expect(evaluarEscritura("I am learnig English at school", item("I am learning English at school.")).resultado).toBe(
      "aceptable",
    );
  });
  it("oracion con contraccion -> perfecto", () => {
    expect(evaluarEscritura("I'm fine, thank you", item("I am fine, thank you.")).resultado).toBe("perfecto");
  });
  it("oracion distinta -> incorrecto", () => {
    expect(evaluarEscritura("She eats a banana", item("She eats an apple.")).resultado).toBe("incorrecto");
  });
  it("respuesta vacia -> incorrecto con mensaje claro", () => {
    expect(evaluarEscritura("   ", item("play"))).toEqual({
      resultado: "incorrecto",
      mensaje: "Type an answer.",
    });
  });
});

describe("evaluarPronunciacion: palabras sueltas", () => {
  const eat = item("eat", [], ["it", "eight", "hate"]);

  it("palabra exacta -> perfecto", () => {
    expect(evaluarPronunciacion(["eat"], eat).resultado).toBe("perfecto");
  });
  it('el caso real del usuario: "eight", "8" e "it" cuentan como aceptable', () => {
    for (const oido of ["eight", "8", "it", "eight eight eight", "It."]) {
      expect(evaluarPronunciacion([oido], eat).resultado).toBe("aceptable");
    }
  });
  it("palabras sin relacion -> incorrecto", () => {
    expect(evaluarPronunciacion(["banana"], eat).resultado).toBe("incorrecto");
  });
  it("revisa todas las alternativas del microfono, no solo la primera", () => {
    expect(evaluarPronunciacion(["banana", "eat"], eat).resultado).toBe("perfecto");
  });
  it("sin nada que evaluar -> incorrecto", () => {
    expect(evaluarPronunciacion(["", "  "], eat).resultado).toBe("incorrecto");
  });
});

describe("evaluarPronunciacion: oraciones", () => {
  const oracion = item("I play soccer every day.");

  it("oracion completa -> perfecto", () => {
    expect(evaluarPronunciacion(["I play soccer every day"], oracion).resultado).toBe("perfecto");
  });
  it("falta una palabra de cinco -> aceptable e indica cual", () => {
    const evaluacion = evaluarPronunciacion(["I play soccer every"], oracion);
    expect(evaluacion.resultado).toBe("aceptable");
    expect(evaluacion.palabrasFallidas).toEqual(["day"]);
  });
  it("palabras parecidas cuentan (pray ~ play)", () => {
    expect(evaluarPronunciacion(["I pray soccer every day"], oracion).resultado).toBe("aceptable");
  });
  it("menos de 3/4 de las palabras -> incorrecto", () => {
    expect(evaluarPronunciacion(["I like pizza"], oracion).resultado).toBe("incorrecto");
  });
});
