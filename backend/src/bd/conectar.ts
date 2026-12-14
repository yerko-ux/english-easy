import { fileURLToPath } from "node:url";
import pg from "pg";
import { config } from "../config.js";
import { conectarPostgres, crearPglite, type BaseDatos } from "./baseDatos.js";
import { aplicarMigraciones } from "./migraciones.js";

/** Carpeta de la base embebida: backend/datos-locales (sin importar desde donde se ejecute). */
export const CARPETA_PGLITE = fileURLToPath(new URL("../../datos-locales", import.meta.url));

/** PostgreSQL responde 3D000 cuando la base de datos pedida no existe. */
async function baseExiste(url: string): Promise<boolean> {
  const cliente = new pg.Client({ connectionString: url });
  try {
    await cliente.connect();
    return true;
  } catch (error) {
    if ((error as { code?: string }).code === "3D000") return false;
    throw error; // otro problema (contrasena, servidor apagado...): que se vea
  } finally {
    await cliente.end().catch(() => {});
  }
}

/**
 * Crea la base de datos de la URL (por ejemplo "aprende_verbos") si todavia no existe.
 * Normalmente ya existe (la crea el lanzador con su propio usuario), asi que solo se comprueba.
 */
export async function crearBaseSiNoExiste(url: string): Promise<void> {
  const nombreBase = decodeURIComponent(new URL(url).pathname.slice(1));
  if (!/^[a-z_][a-z0-9_]*$/.test(nombreBase)) {
    throw new Error(`Nombre de base no valido: "${nombreBase}" (usa minusculas, numeros y _)`);
  }
  if (await baseExiste(url)) return;

  // Para crear una base hay que conectarse a otra que ya exista: "postgres"
  const mantenimiento = new URL(url);
  mantenimiento.pathname = "/postgres";
  const cliente = new pg.Client({ connectionString: mantenimiento.toString() });
  await cliente.connect();
  try {
    const existe = await cliente.query("SELECT 1 FROM pg_database WHERE datname = $1", [nombreBase]);
    if (existe.rowCount === 0) {
      // CREATE DATABASE no admite parametros; el nombre ya fue validado arriba
      await cliente.query(`CREATE DATABASE ${nombreBase}`);
      console.log(`Base de datos "${nombreBase}" creada.`);
    }
  } finally {
    await cliente.end();
  }
}

/** Abre la base que corresponda segun el .env y la deja al dia (migraciones pendientes). */
export async function conectarBaseDatos(): Promise<BaseDatos> {
  let bd: BaseDatos;
  let descripcion: string;

  if (config.urlBaseDatos) {
    await crearBaseSiNoExiste(config.urlBaseDatos);
    bd = conectarPostgres(config.urlBaseDatos, config.maxConexionesBd);
    descripcion = `PostgreSQL (${new URL(config.urlBaseDatos).host})`;
  } else {
    bd = crearPglite(CARPETA_PGLITE);
    descripcion = "PostgreSQL embebido (PGlite) en backend/datos-locales";
  }

  try {
    const aplicadas = await aplicarMigraciones(bd);
    if (aplicadas.length > 0) console.log("Migraciones aplicadas:", aplicadas.join(", "));
  } catch (error) {
    await bd.cerrar();
    throw error;
  }
  console.log("Base de datos:", descripcion);
  return bd;
}
