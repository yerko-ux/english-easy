import { existsSync } from "node:fs";
import express, { type Express } from "express";
import compression from "compression";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import type { BaseDatos } from "./bd/baseDatos.js";
import { config } from "./config.js";
import { manejarErrores, rutaNoEncontrada } from "./middlewares/manejoErrores.js";
import { crearRutasAuth } from "./modulos/auth/auth.rutas.js";
import { crearRutasCatalogo } from "./modulos/contenido/catalogo.rutas.js";
import { crearRutasPractica } from "./modulos/practica/practica.rutas.js";
import { crearRutasCompetencias } from "./modulos/competencias/competencias.rutas.js";

interface OpcionesApp {
  /** Carpeta del frontend compilado (frontend/dist). Si no existe, solo se sirve la API. */
  carpetaFrontend?: string;
}

/**
 * Crea la aplicacion recibiendo la base de datos como parametro
 * ("inyeccion de dependencias"): el servidor le pasa PostgreSQL real y
 * las pruebas le pasan una base en memoria.
 */
export function crearApp(bd: BaseDatos, opciones: OpcionesApp = {}): Express {
  const app = express();
  const carpetaFrontend = opciones.carpetaFrontend ?? config.carpetaFrontend;

  app.disable("x-powered-by");
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          // En localhost (http) no se debe forzar https; detras de HTTPS si
          upgradeInsecureRequests: config.cookieSegura ? [] : null,
        },
      },
    }),
  );
  app.use(compression()); // respuestas comprimidas (gzip): menos datos por la red
  app.use(express.json({ limit: "20kb" })); // rechaza cuerpos enormes
  app.use(cookieParser());

  // ---------- API ----------
  app.get("/api/salud", (_peticion, respuesta) => {
    respuesta.json({ estado: "ok" });
  });
  app.use("/api/auth", crearRutasAuth(bd));
  app.use("/api/categorias", crearRutasCatalogo(bd));
  app.use("/api/practica", crearRutasPractica(bd));
  app.use("/api/competencias", crearRutasCompetencias(bd));
  app.use("/api", rutaNoEncontrada);

  // ---------- Frontend compilado (un solo servidor para todo) ----------
  if (existsSync(carpetaFrontend + "index.html")) {
    // Los archivos de /assets llevan un "hash" en el nombre: se pueden guardar en cache 1 ano
    app.use("/assets", express.static(carpetaFrontend + "assets", { immutable: true, maxAge: "1y" }));
    app.use(express.static(carpetaFrontend, { index: false }));
    // Cualquier otra ruta (/competencias/ABC123...) la resuelve React Router
    app.get(/^(?!\/api\/).*/, (_peticion, respuesta) => {
      respuesta.sendFile(carpetaFrontend + "index.html");
    });
  }

  app.use(rutaNoEncontrada);
  app.use(manejarErrores);
  return app;
}
