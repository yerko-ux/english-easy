// Pruebas del lanzador:  node --test scripts/lanzador/
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, readdirSync, readFileSync, utimesSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { explicarErrorPostgres, prepararUsuarioDeLaApp } from "./baseDeDatos.mjs";
import { algoEscuchaEn } from "./sistema.mjs";
import { RAIZ, construirUrlPostgres, contenidoEnv, hashDeArchivo, necesitaCompilar } from "./utilidades.mjs";

test("la contrasena se codifica para que la URL sea valida aunque tenga simbolos", () => {
  const url = construirUrlPostgres({ usuario: "postgres", contrasena: "a@b:c/d e#1", puerto: "5432", base: "x" });
  assert.equal(url, "postgres://postgres:a%40b%3Ac%2Fd%20e%231@localhost:5432/x");
  assert.equal(decodeURIComponent(new URL(url).password), "a@b:c/d e#1");
});

test("el .env lleva DATABASE_URL solo si se eligio PostgreSQL", () => {
  const conPostgres = contenidoEnv({ urlBaseDatos: "postgres://u:p@localhost:5432/x", jwtSecreto: "s".repeat(64) });
  assert.match(conPostgres, /^DATABASE_URL=postgres:\/\/u:p@localhost:5432\/x$/m);
  assert.match(conPostgres, /^JWT_SECRETO=s{64}$/m);
  assert.doesNotMatch(contenidoEnv({ urlBaseDatos: null, jwtSecreto: "s" }), /^DATABASE_URL=/m);
});

test("solo se recompila si el codigo es mas nuevo que lo compilado", () => {
  const carpeta = mkdtempSync(join(tmpdir(), "compilar-"));
  const fuente = join(carpeta, "app.ts");
  const resultado = join(carpeta, "app.js");
  writeFileSync(fuente, "1");
  assert.equal(necesitaCompilar([carpeta], resultado), true, "falta el resultado");

  writeFileSync(resultado, "1");
  utimesSync(fuente, new Date(2020, 0, 1), new Date(2020, 0, 1));
  utimesSync(resultado, new Date(2021, 0, 1), new Date(2021, 0, 1));
  assert.equal(necesitaCompilar([fuente], resultado), false, "resultado al dia");

  utimesSync(fuente, new Date(2022, 0, 1), new Date(2022, 0, 1));
  assert.equal(necesitaCompilar([fuente], resultado), true, "la fuente cambio");
});

test("el hash detecta cambios en package-lock.json", () => {
  const archivo = join(mkdtempSync(join(tmpdir(), "hash-")), "package-lock.json");
  writeFileSync(archivo, "a");
  const antes = hashDeArchivo(archivo);
  writeFileSync(archivo, "b");
  assert.notEqual(hashDeArchivo(archivo), antes);
  assert.equal(hashDeArchivo(archivo + ".no-existe"), "sin-archivo");
});

test("detecta si hay un programa escuchando en un puerto (como PostgreSQL en 127.0.0.1)", async () => {
  const servidor = createServer().listen(0, "127.0.0.1");
  await once(servidor, "listening");
  const { port } = servidor.address();
  assert.equal(await algoEscuchaEn(port), true);
  servidor.close();
  await once(servidor, "close");
  assert.equal(await algoEscuchaEn(port), false);
});

test("los errores de conexion se explican en espanol", () => {
  assert.equal(explicarErrorPostgres({ code: "28P01" }), "Usuario o contrasena incorrectos.");
  assert.match(explicarErrorPostgres({ code: "ECONNREFUSED" }), /no responde/);
  assert.match(explicarErrorPostgres({ message: "algo raro" }), /algo raro/);
});

test("minimo privilegio: la app usa su propio usuario, sin poderes de administrador", async () => {
  const bd = new PGlite();
  const cliente = { query: (sql, params) => bd.query(sql, params), end: async () => {} };
  // Simula una base de la version anterior: una tabla creada por el administrador
  await bd.exec("CREATE TABLE vieja (id int PRIMARY KEY); INSERT INTO vieja VALUES (1);");

  const rol = "aprende_verbos_app";
  await prepararUsuarioDeLaApp({
    admin: cliente,
    conectarA: async () => cliente,
    base: "postgres",
    rol,
    clave: "c'la\"ve",
  });

  const [usuario] = (
    await bd.query("SELECT rolsuper, rolcreaterole, rolcreatedb FROM pg_roles WHERE rolname = $1", [rol])
  ).rows;
  assert.deepEqual(usuario, { rolsuper: false, rolcreaterole: false, rolcreatedb: false });

  await bd.exec(`SET ROLE ${rol}`);
  // Puede usar lo que ya existia (ahora es suyo)...
  assert.equal((await bd.query("SELECT count(*)::int AS n FROM vieja")).rows[0].n, 1);
  // ...y aplicar las migraciones reales de la app
  const carpeta = join(RAIZ, "base-de-datos", "migraciones");
  for (const archivo of readdirSync(carpeta).sort()) {
    await bd.exec(readFileSync(join(carpeta, archivo), "utf8"));
  }
  assert.equal((await bd.query("SELECT count(*)::int AS n FROM item")).rows[0].n, 126);
  // ...pero NO puede hacer cosas de administrador
  await assert.rejects(bd.exec("CREATE ROLE intruso"), /permission denied/);
  await bd.close();
});
