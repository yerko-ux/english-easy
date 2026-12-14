// Funciones puras del lanzador (sin pantalla ni procesos): faciles de probar.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** Carpeta raiz del proyecto (donde esta package.json). */
export const RAIZ = fileURLToPath(new URL("../..", import.meta.url));

/** Version de la app, escrita en un solo lugar: el package.json de la raiz. */
export const VERSION = JSON.parse(readFileSync(join(RAIZ, "package.json"), "utf8")).version;

/** URL de conexion a PostgreSQL. La contrasena se codifica: puede tener @, :, / o espacios. */
export function construirUrlPostgres({ usuario, contrasena, host = "localhost", puerto, base }) {
  return `postgres://${encodeURIComponent(usuario)}:${encodeURIComponent(contrasena)}@${host}:${puerto}/${base}`;
}

/** Contenido del archivo backend/.env */
export function contenidoEnv({ urlBaseDatos, jwtSecreto }) {
  return [
    "# Creado automaticamente por INICIAR.bat. NO compartas este archivo: tiene contrasenas.",
    "# Para cambiar la base de datos ejecuta CAMBIAR_BASE_DE_DATOS.bat",
    urlBaseDatos
      ? `DATABASE_URL=${urlBaseDatos}`
      : "# Sin DATABASE_URL: se usa la base integrada (backend/datos-locales)",
    `JWT_SECRETO=${jwtSecreto}`,
    "",
  ].join("\n");
}

export function hashDeArchivo(ruta) {
  return existsSync(ruta) ? createHash("sha256").update(readFileSync(ruta)).digest("hex") : "sin-archivo";
}

/** Fecha de modificacion mas reciente dentro de una lista de archivos o carpetas. */
export function ultimaModificacion(rutas) {
  let ultima = 0;
  for (const ruta of rutas) {
    if (!existsSync(ruta)) continue;
    const info = statSync(ruta);
    if (info.isDirectory()) {
      const hijos = readdirSync(ruta).map((nombre) => join(ruta, nombre));
      ultima = Math.max(ultima, ultimaModificacion(hijos));
    } else {
      ultima = Math.max(ultima, info.mtimeMs);
    }
  }
  return ultima;
}

/** true si falta el resultado compilado o alguna fuente es mas nueva que el. */
export function necesitaCompilar(fuentes, resultado) {
  return !existsSync(resultado) || ultimaModificacion(fuentes) > statSync(resultado).mtimeMs;
}
