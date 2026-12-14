// Todo lo que el lanzador muestra en la ventana y lo que lee del teclado.
import { createInterface } from "node:readline";

const color = (codigo) => (texto) => (process.stdout.isTTY ? `\x1b[${codigo}m${texto}\x1b[0m` : texto);
export const verde = color("32");
export const amarillo = color("33");
export const rojo = color("31");
export const negrita = color("1");

export function paso(texto) {
  console.log("\n" + negrita("▶ " + texto));
}

export function mostrarAppLista(url) {
  console.log("\n" + verde("══════════════════════════════════════════════"));
  console.log(verde("  ✓ English Easy esta funcionando"));
  console.log(verde(`  → ${url}`));
  console.log(verde("══════════════════════════════════════════════"));
  console.log("No cierres esta ventana mientras uses la app.");
  console.log("Para apagarla, cierra esta ventana o presiona Ctrl + C.\n");
}

/**
 * Lee respuestas del teclado de a una linea. Funciona igual con teclado real
 * y con texto "entubado" (lo usan las pruebas automaticas).
 */
export function crearConsola() {
  const lector = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
  const pendientes = [];
  const esperando = [];
  let cerrado = false;
  let ocultar = false;

  lector.on("line", (linea) => (esperando.length ? esperando.shift()(linea) : pendientes.push(linea)));
  lector.on("close", () => {
    cerrado = true;
    while (esperando.length) esperando.shift()("");
  });
  // Para la contrasena: no mostrar lo que se escribe (readline no trae esta opcion,
  // por eso se reemplaza su metodo interno de escritura mientras se pide la clave)
  const escribirOriginal = lector._writeToOutput.bind(lector);
  lector._writeToOutput = (texto) => {
    if (!ocultar) escribirOriginal(texto);
  };

  function siguienteLinea() {
    if (pendientes.length) return Promise.resolve(pendientes.shift());
    if (cerrado) return Promise.resolve("");
    return new Promise((resolver) => esperando.push(resolver));
  }

  return {
    async preguntar(texto, { oculto = false, porDefecto = "" } = {}) {
      process.stdout.write(texto);
      ocultar = oculto;
      const linea = await siguienteLinea();
      ocultar = false;
      if (oculto) process.stdout.write("\n");
      return linea.trim() || porDefecto;
    },
    cerrar: () => lector.close(),
  };
}
