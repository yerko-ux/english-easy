import { Router } from "express";
import type { BaseDatos } from "../../bd/baseDatos.js";
import { requiereSesion, usuarioActual } from "../../middlewares/autenticacion.js";
import { crearServicioCatalogo } from "./catalogo.servicio.js";

/** Pantalla de inicio: las 5 opciones, sus niveles y el progreso del usuario. */
export function crearRutasCatalogo(bd: BaseDatos): Router {
  const servicio = crearServicioCatalogo(bd);
  const rutas = Router();
  rutas.use(requiereSesion);

  rutas.get("/", async (_peticion, respuesta) => {
    respuesta.json({ categorias: await servicio.catalogoPara(usuarioActual(respuesta).id) });
  });

  return rutas;
}
