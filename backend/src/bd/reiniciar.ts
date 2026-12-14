// Comando: npm run bd:reiniciar
// BORRA todos los datos (usuarios, progreso, competencias) y vuelve a crear la base
// desde las migraciones. Pide confirmacion porque no se puede deshacer.
import { createInterface } from "node:readline/promises";
import { config } from "../config.js";
import { conectarPostgres, crearPglite, type BaseDatos } from "./baseDatos.js";
import { CARPETA_PGLITE, crearBaseSiNoExiste } from "./conectar.js";
import { aplicarMigraciones, borrarTodo } from "./migraciones.js";

async function confirmar(): Promise<boolean> {
  if (process.argv.includes("--si")) return true;
  const consola = createInterface({ input: process.stdin, output: process.stdout });
  const respuesta = await consola.question(
    "Esto BORRA todos los usuarios, el progreso y las competencias. Escribe SI para continuar: ",
  );
  consola.close();
  return respuesta.trim().toUpperCase() === "SI";
}

async function principal(): Promise<void> {
  if (!(await confirmar())) {
    console.log("Cancelado. No se borro nada.");
    return;
  }

  let bd: BaseDatos;
  if (config.urlBaseDatos) {
    await crearBaseSiNoExiste(config.urlBaseDatos);
    bd = conectarPostgres(config.urlBaseDatos);
  } else {
    bd = crearPglite(CARPETA_PGLITE);
  }

  try {
    await borrarTodo(bd);
    const aplicadas = await aplicarMigraciones(bd);
    console.log("Base reiniciada. Migraciones aplicadas:", aplicadas.join(", "));
  } finally {
    await bd.cerrar();
  }
}

principal().catch((error: unknown) => {
  console.error("No se pudo reiniciar la base de datos:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
