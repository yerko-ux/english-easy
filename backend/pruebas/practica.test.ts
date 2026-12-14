import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Express } from "express";
import type { BaseDatos } from "../src/bd/baseDatos.js";
import { crearEntorno, textoDelItem, usuarioConSesion } from "./ayudantes.js";

let bd: BaseDatos;
let app: Express;
let ana: ReturnType<typeof request.agent>;

beforeAll(async () => {
  ({ bd, app } = await crearEntorno());
  ana = await usuarioConSesion(app, "ana");
});
afterAll(() => bd.cerrar());

describe("catalogo", () => {
  it("muestra las 5 opciones principales; Canciones aparece como no disponible", async () => {
    const respuesta = await ana.get("/api/categorias");
    expect(respuesta.status).toBe(200);
    const codigos = respuesta.body.categorias.map((c: { codigo: string }) => c.codigo);
    expect(codigos).toEqual(["flashcards", "oraciones", "preguntas", "frases", "canciones"]);

    // La interfaz va en ingles (migracion 004)
    const nombres = respuesta.body.categorias.map((c: { nombre: string }) => c.nombre);
    expect(nombres).toEqual(["Emoji Practice", "Sentences", "Questions & Answers", "Common Phrases", "Songs"]);
    expect(respuesta.body.categorias[0].niveles.map((n: { nombre: string }) => n.nombre)).toEqual([
      "Basic",
      "Intermediate",
      "Advanced",
    ]);

    const canciones = respuesta.body.categorias.find((c: { codigo: string }) => c.codigo === "canciones");
    expect(canciones.disponible).toBe(false);

    const flash = respuesta.body.categorias[0];
    expect(flash.modalidades).toEqual(["escritura", "pronunciacion", "listening"]);
    expect(flash.niveles.map((n: { codigo: string; total: number }) => [n.codigo, n.total])).toEqual([
      ["basico", 16],
      ["medio", 10],
      ["avanzado", 10],
    ]);
  });

  it("sin sesion no se puede ver el contenido", async () => {
    expect((await request(app).get("/api/categorias")).status).toBe(401);
    expect((await request(app).get("/api/practica/flashcards/basico/escritura")).status).toBe(401);
  });
});

describe("leccion de escritura", () => {
  it("emoji practice returns emoji clues and an English dictation target", async () => {
    const respuesta = await ana.get("/api/practica/flashcards/basico/escritura");
    expect(respuesta.status).toBe(200);
    expect(respuesta.body.ejercicios).toHaveLength(16);
    for (const ejercicio of respuesta.body.ejercicios) {
      expect(ejercicio.textoEn).toMatch(/^[a-z]+$/);
      expect(ejercicio.opciones).toBeNull();
      expect(ejercicio.imagen).toBeNull();
      expect(ejercicio.emoji).toBeTruthy();
    }
  });

  it("sentence writing uses English dictation instead of Spanish translation", async () => {
    const respuesta = await ana.get("/api/practica/oraciones/basico/escritura");
    expect(respuesta.body.ejercicios[0].enunciado).toBeNull();
    expect(respuesta.body.ejercicios[0].textoEn).toBe("I play soccer.");
  });

  it("acierto -> se guarda el intento y aparece como dominado en el progreso", async () => {
    const leccion = await ana.get("/api/practica/flashcards/basico/escritura");
    const itemId = leccion.body.ejercicios[0].itemId;

    const malo = await ana.post("/api/practica/responder").send({ itemId, modalidad: "escritura", respuesta: "cat" });
    expect(malo.body.resultado).toBe("incorrecto");
    expect(malo.body.respuestaCorrecta).toBeNull(); // no se revela al fallar

    const bueno = await ana.post("/api/practica/responder").send({ itemId, modalidad: "escritura", respuesta: "Play" });
    expect(bueno.body.resultado).toBe("perfecto");

    const otraVez = await ana.get("/api/practica/flashcards/basico/escritura");
    expect(otraVez.body.dominados).toEqual([itemId]);

    const intentos = await bd.consultar<{ resultado: string }>(
      "SELECT resultado FROM intento WHERE item_id = $1 ORDER BY id",
      [itemId],
    );
    expect(intentos.map((i) => i.resultado)).toEqual(["incorrecto", "perfecto"]);

    const catalogo = await ana.get("/api/categorias");
    expect(catalogo.body.categorias[0].niveles[0].dominados.escritura).toBe(1);
  });

  it("'Mostrar respuesta' devuelve la respuesta pero NO cuenta como acierto", async () => {
    const leccion = await ana.get("/api/practica/flashcards/basico/escritura");
    const itemId = leccion.body.ejercicios[1].itemId;
    const revelar = await ana.post("/api/practica/revelar").send({ itemId, modalidad: "escritura" });
    expect(revelar.body.respuesta).toBe("eat");

    const otraVez = await ana.get("/api/practica/flashcards/basico/escritura");
    expect(otraVez.body.dominados).not.toContain(itemId);
  });

  it("the hint stays in English and does not reveal the complete answer", async () => {
    const leccion = await ana.get("/api/practica/flashcards/basico/escritura");
    const pista = await ana.get(`/api/practica/pista?itemId=${leccion.body.ejercicios[0].itemId}&modalidad=escritura`);
    expect(pista.body.pista).toContain("Starts with");
    expect(pista.body.pista).not.toContain("jugar");
    expect(pista.body.pista).not.toContain("play");
  });
});

describe("pronunciacion y listening", () => {
  it("pronunciacion de una oracion evaluada en el servidor", async () => {
    const leccion = await ana.get("/api/practica/oraciones/basico/pronunciacion");
    const ejercicio = leccion.body.ejercicios[0];
    expect(ejercicio.textoEn).toBe("I play soccer.");
    expect(ejercicio).not.toHaveProperty("significado");

    const respuesta = await ana
      .post("/api/practica/responder")
      .send({ itemId: ejercicio.itemId, modalidad: "pronunciacion", transcripciones: ["I play soccer"] });
    expect(respuesta.body.resultado).toBe("perfecto");
  });

  it("listening: 4 opciones distintas, una correcta", async () => {
    const leccion = await ana.get("/api/practica/frases/basico/listening");
    const ejercicio = leccion.body.ejercicios[0];
    const { texto_en } = await textoDelItem(bd, ejercicio.itemId);

    expect(ejercicio.opciones).toHaveLength(4);
    expect(new Set(ejercicio.opciones).size).toBe(4);
    expect(ejercicio.opciones).toContain(texto_en);

    const bien = await ana
      .post("/api/practica/responder")
      .send({ itemId: ejercicio.itemId, modalidad: "listening", respuesta: texto_en });
    expect(bien.body.resultado).toBe("perfecto");
  });

  it("question listening plays the question and offers English answers", async () => {
    const leccion = await ana.get("/api/practica/preguntas/basico/listening");
    const ejercicio = leccion.body.ejercicios[0];
    expect(ejercicio.textoEn).toBe("What is your name?");
    expect(ejercicio.opciones).toContain("My name is Ana.");
  });
});

describe("validaciones", () => {
  it("Canciones todavia no se puede practicar", async () => {
    const respuesta = await ana.get("/api/practica/canciones/basico/pronunciacion");
    expect(respuesta.status).toBe(400);
  });
  it("categoria o modalidad inexistente", async () => {
    expect((await ana.get("/api/practica/inventada/basico/escritura")).status).toBe(404);
    expect((await ana.get("/api/practica/flashcards/basico/bailar")).status).toBe(400);
  });
});
