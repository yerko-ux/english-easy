import type { RequestHandler, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { ErrorHttp } from "../errores.js";

export const NOMBRE_COOKIE = "sesion";

export interface UsuarioSesion {
  id: number;
  nombreUsuario: string;
}

interface ContenidoToken {
  sub: string;
  nombre: string;
}

export function firmarToken(usuario: UsuarioSesion): string {
  const contenido: ContenidoToken = { sub: String(usuario.id), nombre: usuario.nombreUsuario };
  return jwt.sign(contenido, config.jwtSecreto, { expiresIn: `${config.duracionSesionHoras}h` });
}

export function leerToken(token: string): UsuarioSesion | null {
  try {
    const contenido = jwt.verify(token, config.jwtSecreto) as ContenidoToken;
    return { id: Number(contenido.sub), nombreUsuario: contenido.nombre };
  } catch {
    return null; // vencido, alterado o firmado con otra clave
  }
}

/** Protege una ruta: solo pasa quien tenga una sesion valida. */
export const requiereSesion: RequestHandler = (peticion, respuesta, siguiente) => {
  const token: unknown = peticion.cookies?.[NOMBRE_COOKIE];
  const usuario = typeof token === "string" ? leerToken(token) : null;
  if (!usuario) {
    throw new ErrorHttp(401, "Please log in to continue.");
  }
  respuesta.locals.usuario = usuario;
  siguiente();
};

/** Usuario que hizo la peticion (solo en rutas protegidas con requiereSesion). */
export function usuarioActual(respuesta: Response): UsuarioSesion {
  return respuesta.locals.usuario as UsuarioSesion;
}
