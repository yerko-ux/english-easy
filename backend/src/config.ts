import { existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { z } from "zod";

// Lee backend/.env si existe (Node 20.12+ trae esta funcion, sin librerias extra).
// La ruta se calcula desde este archivo, asi funciona sin importar desde donde se ejecute.
const archivoEnv = fileURLToPath(new URL("../.env", import.meta.url));
if (existsSync(archivoEnv)) {
  process.loadEnvFile(archivoEnv);
}

const esquemaEntorno = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PUERTO: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().trim().optional(),
  JWT_SECRETO: z.string().min(16, "JWT_SECRETO debe tener al menos 16 caracteres").optional(),
  // Conexiones simultaneas a PostgreSQL por cada instancia del servidor
  BD_MAX_CONEXIONES: z.coerce.number().int().min(1).max(100).default(10),
  // true solo si la app se sirve por HTTPS (en internet); en localhost debe ser false
  COOKIE_SEGURA: z
    .enum(["true", "false"])
    .default("false")
    .transform((valor) => valor === "true"),
});

const entorno = esquemaEntorno.parse(process.env);

if (entorno.NODE_ENV === "production" && !entorno.JWT_SECRETO) {
  throw new Error("Falta JWT_SECRETO en el archivo .env (obligatorio en produccion).");
}

export const config = {
  entorno: entorno.NODE_ENV,
  puerto: entorno.PUERTO,
  // Vacio -> base PostgreSQL embebida (PGlite) en la carpeta datos-locales
  urlBaseDatos: entorno.DATABASE_URL || undefined,
  // Sin clave en desarrollo: se genera una al azar (las sesiones se cierran al reiniciar)
  jwtSecreto: entorno.JWT_SECRETO ?? randomBytes(32).toString("hex"),
  duracionSesionHoras: 24 * 7,
  maxConexionesBd: entorno.BD_MAX_CONEXIONES,
  cookieSegura: entorno.COOKIE_SEGURA,
  // Si existe el frontend compilado (npm run build), el backend tambien lo sirve
  carpetaFrontend: fileURLToPath(new URL("../../frontend/dist/", import.meta.url)),
};
