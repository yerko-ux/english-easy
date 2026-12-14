import { describe, expect, it } from "vitest";
import { CANCIONES } from "./datosKaraoke";
import {
  cancionPersonalizada, crearMarcas, formatoTiempo, marcaActual, textoParaNivel, palabrasResaltadas,
} from "./logicaKaraoke";
import { permisoNivel } from "./useReproductorKaraoke";

describe("karaoke sincronizado", () => {
  const cancion = CANCIONES[0]!;
  const marcas = crearMarcas(cancion);

  it("prepara seis canciones sin perder las dos originales", () => {
    expect(CANCIONES.map((item) => item.id)).toEqual([
      "i-will", "friends", "wind-of-change", "stand-by-me", "titanium", "ibiza",
    ]);
    expect(CANCIONES.every((item) => item.estrofas.length > 0)).toBe(true);
  });

  it("marca el inicio vocal y las estrofas en una barra con tiempos crecientes", () => {
    expect(marcas[0]!.inicio).toBeCloseTo(0.26);
    expect(marcaActual(marcas, 0)).toBe(-1);
    expect(marcas[marcas.length - 1]!.fin).toBeCloseTo(cancion.duracion);
    expect(marcas.every((marca, i) => i === 0 || marca.inicio >= marcas[i - 1]!.inicio)).toBe(true);
  });

  it("en facil muestra una linea y en medio muestra la estrofa completa", () => {
    const tiempo = marcas[1]!.inicio + 0.1;
    expect(textoParaNivel(cancion, marcas, tiempo, "basic").texto).toBe(marcas[1]!.texto);
    expect(textoParaNivel(cancion, marcas, tiempo, "intermediate").texto).toContain("\n");
    expect(textoParaNivel(cancion, marcas, tiempo, "advanced").texto).toBe("");
  });

  it("ajusta simultaneamente el tiempo de las letras sin cambiar la musica", () => {
    const ajustadas = crearMarcas(cancion, 3);
    expect(ajustadas[0]!.inicio).toBe(marcas[0]!.inicio + 3);
    expect(marcas[0]!.inicio).toBeCloseTo(0.26);
  });

  it("no adelanta el cambio de frase cuando el cantante sigue cantando", () => {
    const amigos = CANCIONES.find((item) => item.id === "friends")!;
    const cues = crearMarcas(amigos);
    expect(cues[0]!.inicio).toBeCloseTo(5.3);
    expect(cues[1]!.inicio).toBeCloseTo(8.09);
    expect(textoParaNivel(amigos, cues, 7.8, "basic").texto).toBe(amigos.estrofas[0]!.lineas[0]);
    expect(textoParaNivel(amigos, cues, 8.12, "basic").texto).toBe(amigos.estrofas[0]!.lineas[1]);
  });

  it("ilumina progresivamente palabras, y rebobinar devuelve la iluminacion", () => {
    const primero = marcas[0]!;
    const comienzo = palabrasResaltadas(primero, primero.inicio + 0.01);
    const avanzado = palabrasResaltadas(primero, primero.inicio + 2.0);
    const deNuevo = palabrasResaltadas(primero, primero.inicio + 0.01);
    expect(comienzo.some((x) => x.estado === "active")).toBe(true);
    expect(avanzado.filter((x) => x.estado === "done").length).toBeGreaterThan(0);
    expect(deNuevo.filter((x) => x.estado === "done").length).toBe(0);
  });

  it("conserva las pausas instrumentales sin inventar cambio de letra", () => {
    const stand = CANCIONES.find((item) => item.id === "stand-by-me")!;
    const cues = crearMarcas(stand);
    expect(cues.find((x) => x.estrofa === 5 && x.linea === 0)?.inicio).toBeCloseTo(160.9);
    expect(cues.every((x) => x.fin >= x.inicio && x.finVoz <= x.fin)).toBe(true);
  });

  it("permite personalizar canciones y sus introducciones", () => {
    const personalizada = cancionPersonalizada({
      titulo: "My Song", letra: "Hello\nWorld\n\nGoodbye\nFriend", audio: "blob:example",
      duracion: 100, bpm: 90, intro: 12,
    });
    expect(crearMarcas(personalizada)[0]!.inicio).toBe(12);
    expect(personalizada.estrofas).toHaveLength(2);
    expect(formatoTiempo(132)).toBe("2:12");
  });
});

describe("niveles progresivos", () => {
  it("abre medio al terminar facil y dificil despues de medio", () => {
    expect(permisoNivel("basic", [])).toBe(true);
    expect(permisoNivel("intermediate", [])).toBe(false);
    expect(permisoNivel("intermediate", ["basic"])).toBe(true);
    expect(permisoNivel("advanced", ["basic"])).toBe(false);
    expect(permisoNivel("advanced", ["basic", "intermediate"])).toBe(true);
  });
});
