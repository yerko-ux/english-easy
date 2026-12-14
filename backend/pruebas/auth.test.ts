import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Express } from "express";
import type { BaseDatos } from "../src/bd/baseDatos.js";
import { crearEntorno } from "./ayudantes.js";

let bd: BaseDatos;
let app: Express;

beforeAll(async () => {
  ({ bd, app } = await crearEntorno());
});
afterAll(() => bd.cerrar());

const credenciales = { nombreUsuario: "Styven", contrasena: "mi-clave-123" };

describe("registro", () => {
  it("crea el usuario y abre sesion con una cookie httpOnly", async () => {
    const respuesta = await request(app).post("/api/auth/registro").send(credenciales);

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.usuario).toMatchObject({ nombreUsuario: "Styven" });
    const cookie = String(respuesta.headers["set-cookie"]);
    expect(cookie).toContain("sesion=");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
  });

  it("guarda la contrasena como hash bcrypt, nunca en texto plano", async () => {
    const [fila] = await bd.consultar<{ contrasena_hash: string }>(
      "SELECT contrasena_hash FROM usuario WHERE nombre_usuario = 'Styven'",
    );
    expect(fila!.contrasena_hash).not.toContain("mi-clave-123");
    expect(fila!.contrasena_hash).toMatch(/^\$2[aby]\$10\$/);
  });

  it("no permite el mismo nombre aunque cambien mayusculas", async () => {
    const respuesta = await request(app)
      .post("/api/auth/registro")
      .send({ ...credenciales, nombreUsuario: "STYVEN" });
    expect(respuesta.status).toBe(409);
    expect(respuesta.body.error).toBe("That username is already taken.");
  });

  it("valida el formato con mensajes en espanol", async () => {
    const conEspacios = await request(app)
      .post("/api/auth/registro")
      .send({ ...credenciales, nombreUsuario: "a b" });
    expect(conEspacios.status).toBe(400);
    expect(conEspacios.body.error).toMatch(/3 to 20 letters/);

    const corta = await request(app).post("/api/auth/registro").send({ nombreUsuario: "nuevo", contrasena: "123" });
    expect(corta.status).toBe(400);
    expect(corta.body.error).toMatch(/at least 8/);
  });
});

describe("inicio de sesion", () => {
  it("entra con las credenciales correctas (sin importar mayusculas del usuario)", async () => {
    const respuesta = await request(app)
      .post("/api/auth/entrar")
      .send({ ...credenciales, nombreUsuario: "styven" });
    expect(respuesta.status).toBe(200);
    expect(respuesta.body.usuario.nombreUsuario).toBe("Styven");
  });

  it("da el MISMO mensaje si falla la contrasena o si el usuario no existe", async () => {
    const claveMala = await request(app)
      .post("/api/auth/entrar")
      .send({ ...credenciales, contrasena: "otra-clave-999" });
    const noExiste = await request(app)
      .post("/api/auth/entrar")
      .send({ nombreUsuario: "fantasma", contrasena: "x".repeat(8) });

    expect(claveMala.status).toBe(401);
    expect(noExiste.status).toBe(401);
    expect(claveMala.body.error).toBe(noExiste.body.error);
  });

  it("/yo responde 401 sin sesion y los datos del usuario con sesion", async () => {
    expect((await request(app).get("/api/auth/yo")).status).toBe(401);

    const agente = request.agent(app);
    await agente.post("/api/auth/entrar").send(credenciales);
    const yo = await agente.get("/api/auth/yo");
    expect(yo.status).toBe(200);
    expect(yo.body.usuario.nombreUsuario).toBe("Styven");

    await agente.post("/api/auth/salir");
    expect((await agente.get("/api/auth/yo")).status).toBe(401);
  });

  it("rechaza una cookie alterada", async () => {
    const respuesta = await request(app).get("/api/auth/yo").set("Cookie", "sesion=token.falso.alterado");
    expect(respuesta.status).toBe(401);
  });
});

describe("errores generales", () => {
  it("JSON mal formado -> 400 con mensaje, sin detalles internos", async () => {
    const respuesta = await request(app)
      .post("/api/auth/entrar")
      .set("Content-Type", "application/json")
      .send("{esto no es json");
    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error).toMatch(/JSON/);
  });

  it("ruta inexistente -> 404", async () => {
    expect((await request(app).get("/api/no-existe")).status).toBe(404);
  });
});
