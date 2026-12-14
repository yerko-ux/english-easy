import { Router } from "express";
import { z } from "zod";
import type { BaseDatos } from "../../bd/baseDatos.js";
import { requiereSesion, usuarioActual } from "../../middlewares/autenticacion.js";
import { MODALIDADES } from "../contenido/contenido.repositorio.js";
import { esquemaRespuesta } from "../contenido/entrada.esquema.js";
import { crearServicioPractica } from "./practica.servicio.js";

const modalidad = z.enum(MODALIDADES, { error: "Invalid practice mode." });
const idItem = z.coerce.number({ error: "Missing exercise." }).int().positive();

const esquemaResponder = esquemaRespuesta.extend({ itemId: idItem, modalidad });
const esquemaItemModalidad = z.object({ itemId: idItem, modalidad });

export function crearRutasPractica(bd: BaseDatos): Router {
  const servicio = crearServicioPractica(bd);
  const rutas = Router();
  rutas.use(requiereSesion);

  // Ejemplo: GET /api/practica/flashcards/basico/escritura
  rutas.get("/:categoria/:nivel/:modalidad", async (peticion, respuesta) => {
    const leccion = await servicio.leccion({
      usuarioId: usuarioActual(respuesta).id,
      categoria: peticion.params.categoria,
      nivel: peticion.params.nivel,
      modalidad: modalidad.parse(peticion.params.modalidad),
    });
    respuesta.json(leccion);
  });

  rutas.post("/responder", async (peticion, respuesta) => {
    const { itemId, modalidad, ...entrada } = esquemaResponder.parse(peticion.body);
    respuesta.json(await servicio.responder(usuarioActual(respuesta).id, itemId, modalidad, entrada));
  });

  rutas.get("/pista", async (peticion, respuesta) => {
    const { itemId, modalidad } = esquemaItemModalidad.parse(peticion.query);
    respuesta.json(await servicio.pista(itemId, modalidad));
  });

  rutas.post("/revelar", async (peticion, respuesta) => {
    const { itemId, modalidad } = esquemaItemModalidad.parse(peticion.body);
    respuesta.json(await servicio.revelar(usuarioActual(respuesta).id, itemId, modalidad));
  });

  return rutas;
}
