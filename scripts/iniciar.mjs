// =====================================================================
//  Lanzador de English Easy (lo ejecuta INICIAR.bat con doble clic)
// ---------------------------------------------------------------------
//  Coordina los pasos; el detalle de cada uno esta en scripts/lanzador/:
//   utilidades.mjs  funciones puras (URL, .env, saber si hay que compilar)
//   consola.mjs     mensajes en pantalla y lectura del teclado
//   sistema.mjs     npm, puertos y navegador
//   baseDeDatos.mjs asistente de base de datos (PostgreSQL o integrada)
//  Solo usa modulos que vienen con Node.js, salvo "pg" (se instala en el paso 2).
// =====================================================================
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ARCHIVO_ENV, configurarBaseDatos } from "./lanzador/baseDeDatos.mjs";
import { mostrarAppLista, negrita, paso, rojo, verde } from "./lanzador/consola.mjs";
import { PRIMER_PUERTO, abrirNavegador, appRespondeEn, elegirPuerto, entorno, npm } from "./lanzador/sistema.mjs";
import { RAIZ, VERSION, hashDeArchivo, necesitaCompilar } from "./lanzador/utilidades.mjs";

const MARCA_DEPENDENCIAS = join(RAIZ, "node_modules", ".aprende-verbos-instalado");
const ESPERA_MAXIMA_SEGUNDOS = 60;

/** Paso 2: instala dependencias solo si faltan o si cambio package-lock.json. */
function instalarDependencias() {
  const lock = join(RAIZ, "package-lock.json");
  const instalado = existsSync(MARCA_DEPENDENCIAS) ? readFileSync(MARCA_DEPENDENCIAS, "utf8") : "";
  if (existsSync(join(RAIZ, "node_modules")) && hashDeArchivo(lock) === instalado) return;

  paso("Instalando las piezas que usa la app (solo la primera vez, 1 o 2 minutos)...");
  npm(["install", "--no-audit", "--no-fund", "--loglevel=error"]);
  writeFileSync(MARCA_DEPENDENCIAS, hashDeArchivo(lock));
}

/** Paso 4: compila frontend y backend solo si cambio su codigo. */
function compilarSiHaceFalta() {
  const frontend = join(RAIZ, "frontend");
  const fuentesFrontend = ["src", "public", "index.html", "vite.config.ts"].map((ruta) => join(frontend, ruta));
  if (necesitaCompilar(fuentesFrontend, join(frontend, "dist", "index.html"))) {
    paso("Preparando las pantallas de la app...");
    npm(["run", "build", "-w", "frontend"]);
  }

  const backend = join(RAIZ, "backend");
  if (necesitaCompilar([join(backend, "src")], join(backend, "dist", "servidor.js"))) {
    paso("Preparando el servidor...");
    npm(["run", "build", "-w", "backend"]);
  }
}

/** Paso 5: enciende el servidor y abre el navegador cuando responde. */
async function arrancarServidor() {
  const puerto = await elegirPuerto();
  paso("Encendiendo la app...");
  const servidor = spawn(process.execPath, [join(RAIZ, "backend", "dist", "servidor.js")], {
    cwd: RAIZ,
    stdio: "inherit",
    env: { ...entorno, PUERTO: String(puerto) },
  });

  let termino = false;
  servidor.on("exit", (codigo) => {
    termino = true;
    if (codigo !== 0 && codigo !== null) {
      console.log(rojo("\nLa app se detuvo por un error (arriba esta el detalle)."));
      console.log("Si cambiaste la contrasena de PostgreSQL, ejecuta CAMBIAR_BASE_DE_DATOS.bat");
      process.exitCode = 1;
    }
  });
  process.on("SIGINT", () => servidor.kill());
  process.on("SIGTERM", () => servidor.kill());

  for (let espera = 0; espera < ESPERA_MAXIMA_SEGUNDOS * 2 && !termino; espera++) {
    if (await appRespondeEn(puerto)) {
      const url = `http://localhost:${puerto}`;
      mostrarAppLista(url);
      abrirNavegador(url);
      return;
    }
    await new Promise((listo) => setTimeout(listo, 500));
  }
  if (!termino) {
    servidor.kill();
    throw new Error("La app tardo demasiado en encender.");
  }
}

async function principal() {
  console.log(negrita(`\n🦉 English Easy v${VERSION}\n`));
  const reconfigurar = process.argv.includes("--configurar");

  // Paso 1: si ya esta encendida, solo abrir el navegador
  if (!reconfigurar && (await appRespondeEn(PRIMER_PUERTO))) {
    console.log(verde("La app ya esta encendida. Abriendo el navegador..."));
    abrirNavegador(`http://localhost:${PRIMER_PUERTO}`);
    return;
  }

  instalarDependencias();
  if (reconfigurar || !existsSync(ARCHIVO_ENV)) await configurarBaseDatos(); // paso 3
  compilarSiHaceFalta();
  await arrancarServidor();
}

// Solo se ejecuta si se llama directamente (las pruebas importan modulos sin ejecutar nada)
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  principal().catch((error) => {
    console.error(rojo("\n✗ " + (error instanceof Error ? error.message : String(error))));
    process.exitCode = 1;
  });
}
