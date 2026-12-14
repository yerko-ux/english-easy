import { Router, type CookieOptions, type Response } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import type { BaseDatos } from "../../bd/baseDatos.js";
import { config } from "../../config.js";
import {
  NOMBRE_COOKIE,
  firmarToken,
  requiereSesion,
  usuarioActual,
  type UsuarioSesion,
} from "../../middlewares/autenticacion.js";
import { crearServicioAuth } from "./auth.servicio.js";

const esquemaCredenciales = z.object({
  nombreUsuario: z
    .string({ error: "Enter your username." })
    .trim()
    .regex(/^[A-Za-z0-9_]{3,20}$/, "Your username must have 3 to 20 letters, numbers or _ (no spaces)."),
  contrasena: z
    .string({ error: "Enter your password." })
    .min(8, "Your password must have at least 8 characters.")
    .max(72, "Your password can have at most 72 characters."),
});

const opcionesCookie: CookieOptions = {
  httpOnly: true, // JavaScript del navegador no puede leerla (protege contra XSS)
  sameSite: "lax", // no se envia desde otros sitios (protege contra CSRF)
  secure: config.cookieSegura, // solo por HTTPS (COOKIE_SEGURA=true en internet)
  maxAge: config.duracionSesionHoras * 60 * 60 * 1000,
  path: "/",
};

function abrirSesion(respuesta: Response, usuario: UsuarioSesion, estado: number) {
  respuesta.cookie(NOMBRE_COOKIE, firmarToken(usuario), opcionesCookie);
  respuesta.status(estado).json({ usuario });
}

export function crearRutasAuth(bd: BaseDatos): Router {
  const servicio = crearServicioAuth(bd);
  const rutas = Router();

  // Maximo 20 intentos de registro/login cada 15 minutos por IP (fuerza bruta)
  const limitarIntentos = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: config.entorno === "test" ? 1000 : 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many attempts. Please wait a few minutes." },
  });

  rutas.post("/registro", limitarIntentos, async (peticion, respuesta) => {
    const { nombreUsuario, contrasena } = esquemaCredenciales.parse(peticion.body);
    const usuario = await servicio.registrar(nombreUsuario, contrasena);
    abrirSesion(respuesta, usuario, 201);
  });

  rutas.post("/entrar", limitarIntentos, async (peticion, respuesta) => {
    const { nombreUsuario, contrasena } = esquemaCredenciales.parse(peticion.body);
    const usuario = await servicio.iniciarSesion(nombreUsuario, contrasena);
    abrirSesion(respuesta, usuario, 200);
  });

  rutas.post("/salir", (_peticion, respuesta) => {
    respuesta.clearCookie(NOMBRE_COOKIE, { ...opcionesCookie, maxAge: undefined });
    respuesta.status(204).end();
  });

  rutas.get("/yo", requiereSesion, (_peticion, respuesta) => {
    respuesta.json({ usuario: usuarioActual(respuesta) });
  });

  return rutas;
}
