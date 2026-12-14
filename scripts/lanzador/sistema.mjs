// Interaccion con el sistema operativo: npm, puertos y navegador.
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { connect, createServer } from "node:net";
import { delimiter, dirname, join } from "node:path";
import { RAIZ } from "./utilidades.mjs";

export const PRIMER_PUERTO = 3000;
const ULTIMO_PUERTO = 3010;

// Los programas que lanza npm (vite, tsc) necesitan encontrar "node"
export const entorno = { ...process.env, PATH: dirname(process.execPath) + delimiter + (process.env.PATH ?? "") };

function rutaNpm() {
  const carpetaNode = dirname(process.execPath);
  const candidatas = [
    join(carpetaNode, "node_modules", "npm", "bin", "npm-cli.js"), // Windows (instalado o portable)
    join(carpetaNode, "..", "lib", "node_modules", "npm", "bin", "npm-cli.js"), // Linux y macOS
  ];
  const encontrada = candidatas.find((ruta) => existsSync(ruta));
  if (!encontrada) throw new Error("No encontre npm junto a Node.js. Reinstala Node.js LTS.");
  return encontrada;
}

/** Ejecuta npm con el mismo Node que corre el lanzador (no depende del PATH del usuario). */
export function npm(argumentos) {
  const resultado = spawnSync(process.execPath, [rutaNpm(), ...argumentos], {
    cwd: RAIZ,
    stdio: "inherit",
    env: entorno,
  });
  if (resultado.status !== 0) throw new Error(`Fallo el comando: npm ${argumentos.join(" ")}`);
}

export async function appRespondeEn(puerto) {
  try {
    const respuesta = await fetch(`http://localhost:${puerto}/api/salud`, { signal: AbortSignal.timeout(1000) });
    return respuesta.ok;
  } catch {
    return false;
  }
}

/** ¿Hay un programa atendiendo en ese puerto? Se intenta conectar (como lo haria un cliente). */
export function algoEscuchaEn(puerto, host = "127.0.0.1") {
  return new Promise((resolver) => {
    const socket = connect({ port: puerto, host });
    socket.setTimeout(800);
    socket.once("connect", () => {
      socket.destroy();
      resolver(true);
    });
    socket.once("timeout", () => {
      socket.destroy();
      resolver(false);
    });
    socket.once("error", () => resolver(false));
  });
}

/**
 * Un puerto esta libre si nadie responde en el Y ademas se puede ocupar.
 * (En Windows no basta con ocuparlo: se puede "ocupar" un puerto que otro
 * programa ya usa en 127.0.0.1, como hace PostgreSQL.)
 */
async function puertoLibre(puerto) {
  if (await algoEscuchaEn(puerto)) return false;
  return new Promise((resolver) => {
    const prueba = createServer()
      .once("error", () => resolver(false))
      .once("listening", () => prueba.close(() => resolver(true)))
      .listen(puerto);
  });
}

export async function elegirPuerto() {
  for (let puerto = PRIMER_PUERTO; puerto <= ULTIMO_PUERTO; puerto++) {
    if (await puertoLibre(puerto)) return puerto;
  }
  throw new Error(`Los puertos ${PRIMER_PUERTO} a ${ULTIMO_PUERTO} estan ocupados. Cierra otros programas.`);
}

/** Abre la app en Chrome o Edge: los unicos que reconocen la voz (Brave y Firefox no). */
export function abrirNavegador(url) {
  if (process.env.NO_ABRIR_NAVEGADOR) return;
  const lanzar = (programa, argumentos) => spawn(programa, argumentos, { detached: true, stdio: "ignore" }).unref();

  if (process.platform !== "win32") {
    lanzar(process.platform === "darwin" ? "open" : "xdg-open", [url]);
    return;
  }
  const navegadores = [
    join(process.env.PROGRAMFILES ?? "", "Google/Chrome/Application/chrome.exe"),
    join(process.env["PROGRAMFILES(X86)"] ?? "", "Google/Chrome/Application/chrome.exe"),
    join(process.env.LOCALAPPDATA ?? "", "Google/Chrome/Application/chrome.exe"),
    join(process.env["PROGRAMFILES(X86)"] ?? "", "Microsoft/Edge/Application/msedge.exe"),
    join(process.env.PROGRAMFILES ?? "", "Microsoft/Edge/Application/msedge.exe"),
  ];
  const navegador = navegadores.find((ruta) => existsSync(ruta));
  if (navegador) lanzar(navegador, [url]);
  else lanzar("cmd", ["/c", "start", "", url]);
}
