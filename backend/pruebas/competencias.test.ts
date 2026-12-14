import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Express } from "express";
import type { BaseDatos } from "../src/bd/baseDatos.js";
import { generarCodigo, modalidadSegunModo } from "../src/modulos/competencias/competencias.reglas.js";
import { crearEntorno, textoDelItem, usuarioConSesion } from "./ayudantes.js";

type Agente = ReturnType<typeof request.agent>;

let bd: BaseDatos;
let app: Express;

beforeAll(async () => {
  ({ bd, app } = await crearEntorno());
});
afterAll(() => bd.cerrar());

/** Juega toda la competencia acertando exactamente `aciertos` ejercicios. */
async function jugar(agente: Agente, codigo: string, aciertos: number) {
  const inicio = await agente.post(`/api/competencias/${codigo}/iniciar`);
  expect(inicio.status).toBe(200);
  let ultima;
  for (const [indice, ejercicio] of inicio.body.ejercicios.entries()) {
    const { texto_en } = await textoDelItem(bd, ejercicio.itemId);
    const correcta = indice < aciertos;
    const texto = correcta ? texto_en : "zzz";
    ultima = await agente
      .post(`/api/competencias/${codigo}/responder`)
      .send({ orden: ejercicio.orden, respuesta: texto, transcripciones: [texto] });
    expect(ultima.status).toBe(200);
    expect(ultima.body.acierto).toBe(correcta);
  }
  return ultima!.body;
}

describe("reglas de la competencia", () => {
  it("codigos de 6 caracteres sin letras confusas", () => {
    for (let i = 0; i < 50; i++) expect(generarCodigo()).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  });
  it("el modo mixto alterna escritura y pronunciacion", () => {
    expect([1, 2, 3, 4].map((orden) => modalidadSegunModo("mixto", orden))).toEqual([
      "escritura",
      "pronunciacion",
      "escritura",
      "pronunciacion",
    ]);
  });
});

describe("competencia completa entre usuarios", () => {
  let creador: Agente;
  let beto: Agente;
  let caro: Agente;
  let codigo: string;

  beforeAll(async () => {
    creador = await usuarioConSesion(app, "creador");
    beto = await usuarioConSesion(app, "beto");
    caro = await usuarioConSesion(app, "caro");
  });

  it("se crea con un codigo y 10 ejercicios sorteados", async () => {
    const respuesta = await creador
      .post("/api/competencias")
      .send({ categoria: "flashcards", nivel: "basico", modo: "mixto", cantidad: 10 });
    expect(respuesta.status).toBe(201);
    codigo = respuesta.body.codigo;

    const detalle = await beto.get(`/api/competencias/${codigo.toLowerCase()}`); // acepta minusculas
    expect(detalle.body).toMatchObject({ total: 10, modo: "mixto", miEstado: "sin-jugar", creador: "creador" });
  });

  it("ranking: 7 aciertos va primero, 2 aciertos despues (el ejemplo del enunciado)", async () => {
    const final7 = await jugar(beto, codigo, 7);
    expect(final7).toMatchObject({ terminado: true, aciertos: 7, total: 10 });
    await jugar(caro, codigo, 2);

    const detalle = await creador.get(`/api/competencias/${codigo}`);
    const ranking = detalle.body.ranking.map((r: { puesto: number; nombre_usuario: string; aciertos: number }) => [
      r.puesto,
      r.nombre_usuario,
      r.aciertos,
    ]);
    expect(ranking).toEqual([
      [1, "beto", 7],
      [2, "caro", 2],
    ]);
  });

  it("cada ejercicio se responde una sola vez y no se puede volver a jugar", async () => {
    const otraVez = await beto.post(`/api/competencias/${codigo}/iniciar`);
    expect(otraVez.status).toBe(409);

    const responder = await beto.post(`/api/competencias/${codigo}/responder`).send({ orden: 1, respuesta: "x" });
    expect(responder.status).toBe(409);
  });

  it("si empatan en aciertos, gana quien tardo menos", async () => {
    const dani = await usuarioConSesion(app, "dani");
    await jugar(dani, codigo, 7);
    // Simulamos que dani tardo 10 minutos y beto 1 minuto
    await bd.consultar(
      `UPDATE participacion p SET iniciada_en = p.finalizada_en - interval '10 minutes'
       FROM usuario u WHERE u.id = p.usuario_id AND u.nombre_usuario = 'dani'`,
    );
    await bd.consultar(
      `UPDATE participacion p SET iniciada_en = p.finalizada_en - interval '1 minute'
       FROM usuario u WHERE u.id = p.usuario_id AND u.nombre_usuario = 'beto'`,
    );

    const { body } = await creador.get(`/api/competencias/${codigo}`);
    const orden = body.ranking.map(
      (r: { nombre_usuario: string; puesto: number }) => `${r.puesto}-${r.nombre_usuario}`,
    );
    expect(orden).toEqual(["1-beto", "2-dani", "3-caro"]);
    expect(body.ranking[0].milisegundos).toBe(60_000);
  });

  it("la lista muestra mis competencias con mi puesto", async () => {
    const { body } = await beto.get("/api/competencias");
    expect(body.competencias[0]).toMatchObject({ codigo, miPuesto: 1, misAciertos: 7, terminado: true });
  });

  it("si alguien deja la competencia a medias, puede retomarla donde quedo", async () => {
    const eva = await usuarioConSesion(app, "eva");
    const inicio = await eva.post(`/api/competencias/${codigo}/iniciar`);
    const primero = inicio.body.ejercicios[0];
    await eva.post(`/api/competencias/${codigo}/responder`).send({ orden: primero.orden, respuesta: "x" });

    const retomar = await eva.post(`/api/competencias/${codigo}/iniciar`);
    expect(retomar.body.respondidas).toBe(1);
    expect(retomar.body.ejercicios).toHaveLength(9);
  });
});

describe("validaciones de competencias", () => {
  let ana: Agente;
  beforeAll(async () => {
    ana = await usuarioConSesion(app, "ana_val");
  });

  it("no se puede crear con Canciones (aun no disponible)", async () => {
    const respuesta = await ana
      .post("/api/competencias")
      .send({ categoria: "canciones", nivel: "basico", modo: "oral", cantidad: 5 });
    expect(respuesta.status).toBe(400);
  });

  it("cantidad fuera de rango y modo invalido", async () => {
    const pocas = await ana
      .post("/api/competencias")
      .send({ categoria: "oraciones", nivel: "medio", modo: "oral", cantidad: 1 });
    expect(pocas.status).toBe(400);
    expect(pocas.body.error).toMatch(/at least 3/);

    const modo = await ana
      .post("/api/competencias")
      .send({ categoria: "oraciones", nivel: "medio", modo: "cantado", cantidad: 5 });
    expect(modo.status).toBe(400);
  });

  it("codigo mal escrito -> 400; codigo inexistente -> 404", async () => {
    expect((await ana.get("/api/competencias/abc")).status).toBe(400);
    expect((await ana.get("/api/competencias/ZZZZZZ")).status).toBe(404);
  });
});
