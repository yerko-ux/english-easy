import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { crearApp } from "../src/app.js";
import { crearPglite } from "../src/bd/baseDatos.js";
import { aplicarMigraciones, borrarTodo, listarMigraciones } from "../src/bd/migraciones.js";

const CARPETA_REAL = fileURLToPath(new URL("../../base-de-datos/migraciones/", import.meta.url));
const TODAS = [
  "001_esquema.sql",
  "002_datos_iniciales.sql",
  "003_indices_y_regla_de_acierto.sql",
  "004_interfaz_en_ingles.sql",
  "005_emoji_practice.sql",
];

/** Copia las migraciones reales a una carpeta temporal para poder agregar otras de prueba. */
function carpetaDePrueba(): string {
  const carpeta = mkdtempSync(join(tmpdir(), "migraciones-")) + "/";
  cpSync(CARPETA_REAL, carpeta, { recursive: true });
  return carpeta;
}

async function contar(bd: ReturnType<typeof crearPglite>, tabla: string): Promise<number> {
  const [fila] = await bd.consultar<{ n: number }>(`SELECT count(*)::int AS n FROM ${tabla}`);
  return fila!.n;
}

describe("migraciones", () => {
  it("en una base vacia aplica todas en orden; la segunda vez no aplica nada", async () => {
    const bd = crearPglite();
    expect(await aplicarMigraciones(bd)).toEqual(TODAS);
    expect(await contar(bd, "item")).toBe(126);

    expect(await aplicarMigraciones(bd)).toEqual([]); // idempotente: no duplica datos
    expect(await contar(bd, "item")).toBe(126);
    await bd.cerrar();
  });

  it("una migracion nueva se aplica sin perder los datos existentes", async () => {
    const carpeta = carpetaDePrueba();
    const bd = crearPglite();
    await aplicarMigraciones(bd, carpeta);
    await bd.consultar("INSERT INTO usuario (nombre_usuario, contrasena_hash) VALUES ('ana', 'x')");

    writeFileSync(
      carpeta + "099_nueva_oracion.sql",
      `INSERT INTO item (categoria_id, nivel_id, orden, texto_en, texto_es) VALUES (2, 1, 11, 'I teach.', 'Enseño.');`,
    );
    expect(await aplicarMigraciones(bd, carpeta)).toEqual(["099_nueva_oracion.sql"]);
    expect(await contar(bd, "item")).toBe(127);
    expect(await contar(bd, "usuario")).toBe(1); // el usuario sigue ahi
    await bd.cerrar();
  });

  it("si una migracion falla, no queda nada a medias (transaccion)", async () => {
    const carpeta = carpetaDePrueba();
    const bd = crearPglite();
    await aplicarMigraciones(bd, carpeta);

    writeFileSync(
      carpeta + "099_con_error.sql",
      `INSERT INTO item (categoria_id, nivel_id, orden, texto_en, texto_es) VALUES (2, 1, 12, 'Ok.', 'Ok.');
       INSERT INTO tabla_que_no_existe VALUES (1);`,
    );
    await expect(aplicarMigraciones(bd, carpeta)).rejects.toThrow();
    expect(await contar(bd, "item")).toBe(126); // el primer INSERT se deshizo
    const registradas = await bd.consultar<{ nombre: string }>("SELECT nombre FROM migracion");
    expect(registradas.map((r) => r.nombre)).not.toContain("099_con_error.sql");
    await bd.cerrar();
  });

  it("adopta una base creada con la version anterior (sin tabla migracion) sin borrar datos", async () => {
    const bd = crearPglite();
    // Asi quedaba la base con el comando antiguo "bd:crear"
    await bd.ejecutarScript(readFileSync(CARPETA_REAL + "001_esquema.sql", "utf8"));
    await bd.ejecutarScript(readFileSync(CARPETA_REAL + "002_datos_iniciales.sql", "utf8"));
    await bd.consultar("INSERT INTO usuario (nombre_usuario, contrasena_hash) VALUES ('beto', 'x')");

    // 001 and 002 are marked as applied; only newer migrations are applied.
    expect(await aplicarMigraciones(bd)).toEqual(TODAS.slice(2));
    expect(await contar(bd, "usuario")).toBe(1);
    expect(await contar(bd, "migracion")).toBe(TODAS.length);
    await bd.cerrar();
  });

  it("borrarTodo deja la base vacia y las migraciones la recrean", async () => {
    const bd = crearPglite();
    await aplicarMigraciones(bd);
    await bd.consultar("INSERT INTO usuario (nombre_usuario, contrasena_hash) VALUES ('caro', 'x')");
    await borrarTodo(bd);
    expect(await aplicarMigraciones(bd)).toHaveLength(TODAS.length);
    expect(await contar(bd, "usuario")).toBe(0);
    await bd.cerrar();
  });

  it("solo toma archivos con formato 000_nombre.sql", () => {
    const carpeta = carpetaDePrueba();
    writeFileSync(carpeta + "notas.txt", "no es migracion");
    writeFileSync(carpeta + "4_mal_nombre.sql", "SELECT 1;");
    expect(listarMigraciones(carpeta)).toEqual(TODAS);
  });
});

describe("servidor del frontend compilado", () => {
  it("sirve index.html, las rutas de React y los assets con cache; la API sigue respondiendo JSON", async () => {
    const carpeta = mkdtempSync(join(tmpdir(), "frontend-")) + "/";
    writeFileSync(carpeta + "index.html", "<!doctype html><title>App</title>");
    mkdirSync(carpeta + "assets");
    writeFileSync(carpeta + "assets/app-123.js", "console.log(1);");

    const bd = crearPglite();
    await aplicarMigraciones(bd);
    const app = crearApp(bd, { carpetaFrontend: carpeta });

    const inicio = await request(app).get("/");
    expect(inicio.status).toBe(200);
    expect(inicio.text).toContain("<title>App</title>");

    const rutaReact = await request(app).get("/competencias/K7P2QX");
    expect(rutaReact.status).toBe(200);
    expect(rutaReact.text).toContain("<title>App</title>");

    const asset = await request(app).get("/assets/app-123.js");
    expect(asset.headers["cache-control"]).toContain("immutable");

    const api = await request(app).get("/api/no-existe");
    expect(api.status).toBe(404);
    expect(api.body.error).toBe("Route not found.");
    await bd.cerrar();
  });
});
