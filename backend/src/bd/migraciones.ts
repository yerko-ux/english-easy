import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { BaseDatos } from "./baseDatos.js";

// Las migraciones viven fuera del backend (base-de-datos/migraciones/) porque
// tambien se pueden leer y ejecutar a mano desde pgAdmin.
const CARPETA_BASE = fileURLToPath(new URL("../../../base-de-datos/", import.meta.url));
const CARPETA_MIGRACIONES = CARPETA_BASE + "migraciones/";

/** Archivos 001_xxx.sql, 002_xxx.sql... en orden. */
export function listarMigraciones(carpeta = CARPETA_MIGRACIONES): string[] {
  return readdirSync(carpeta)
    .filter((archivo) => /^\d{3}_[a-z0-9_]+\.sql$/.test(archivo))
    .sort();
}

async function tablaExiste(bd: BaseDatos, tabla: string): Promise<boolean> {
  const [fila] = await bd.consultar<{ existe: boolean }>("SELECT to_regclass($1) IS NOT NULL AS existe", [
    `public.${tabla}`,
  ]);
  return fila?.existe ?? false;
}

/**
 * Aplica, en orden, las migraciones que todavia no se aplicaron.
 * Cada una corre dentro de una transaccion: si falla, no queda a medias.
 * Devuelve los nombres de las migraciones aplicadas en esta ejecucion.
 */
export async function aplicarMigraciones(bd: BaseDatos, carpeta = CARPETA_MIGRACIONES): Promise<string[]> {
  const habiaTablasSinRegistro = !(await tablaExiste(bd, "migracion")) && (await tablaExiste(bd, "usuario"));

  await bd.ejecutarScript(`
    CREATE TABLE IF NOT EXISTS migracion (
      nombre      varchar(100) PRIMARY KEY,
      aplicada_en timestamptz  NOT NULL DEFAULT now()
    )`);

  const archivos = listarMigraciones(carpeta);

  // Bases creadas con la version anterior (sin tabla "migracion"): ya tienen el
  // esquema y los datos iniciales, asi que esas dos se marcan como aplicadas.
  if (habiaTablasSinRegistro) {
    for (const nombre of archivos.filter((a) => a.startsWith("001_") || a.startsWith("002_"))) {
      await bd.consultar("INSERT INTO migracion (nombre) VALUES ($1) ON CONFLICT DO NOTHING", [nombre]);
    }
  }

  const yaAplicadas = new Set(
    (await bd.consultar<{ nombre: string }>("SELECT nombre FROM migracion")).map((fila) => fila.nombre),
  );

  const aplicadasAhora: string[] = [];
  for (const nombre of archivos) {
    if (yaAplicadas.has(nombre)) continue;
    const sql = readFileSync(carpeta + nombre, "utf8");
    await bd.transaccion(async (tx) => {
      await tx.ejecutarScript(sql);
      await tx.consultar("INSERT INTO migracion (nombre) VALUES ($1)", [nombre]);
    });
    aplicadasAhora.push(nombre);
  }
  return aplicadasAhora;
}

/** Borra TODAS las tablas de la app (solo para desarrollo: npm run bd:reiniciar). */
export async function borrarTodo(bd: BaseDatos): Promise<void> {
  await bd.ejecutarScript(readFileSync(CARPETA_BASE + "reiniciar.sql", "utf8"));
}
