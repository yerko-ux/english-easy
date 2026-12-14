import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { ErrorHttp } from "../errores.js";

export const rutaNoEncontrada: RequestHandler = (_peticion, respuesta) => {
  respuesta.status(404).json({ error: "Route not found." });
};

/**
 * Ultimo middleware: convierte cualquier error en una respuesta JSON.
 * Los errores inesperados se registran en consola pero NO se envian al
 * navegador (no se filtran detalles internos como el SQL o la pila).
 */
export const manejarErrores: ErrorRequestHandler = (error, _peticion, respuesta, _siguiente) => {
  if (error instanceof ZodError) {
    const primero = error.issues[0];
    respuesta.status(400).json({ error: primero?.message ?? "Invalid data." });
    return;
  }
  if (error instanceof ErrorHttp) {
    respuesta.status(error.estado).json({ error: error.message });
    return;
  }
  if (error?.type === "entity.parse.failed") {
    respuesta.status(400).json({ error: "The request body is not valid JSON." });
    return;
  }
  console.error(error);
  respuesta.status(500).json({ error: "Something went wrong. Please try again." });
};
