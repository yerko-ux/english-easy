import { Router } from "express";
import { z } from "zod";
import type { BaseDatos } from "../../bd/baseDatos.js";
import { requiereSesion, usuarioActual } from "../../middlewares/autenticacion.js";
import { esquemaRespuesta } from "../contenido/entrada.esquema.js";
import { MODOS } from "./competencias.reglas.js";
import { crearServicioCompetencias } from "./competencias.servicio.js";

const esquemaCrear = z.object({
  categoria: z.string({ error: "Choose a category." }).min(1),
  nivel: z.string({ error: "Choose a level." }).min(1),
  modo: z.enum(MODOS, { error: "Choose a mode: written, oral or mixed." }),
  cantidad: z.coerce
    .number()
    .int()
    .min(3, "A competition needs at least 3 exercises.")
    .max(20, "A competition can have at most 20 exercises."),
});

// El codigo se acepta en minusculas o con espacios: " k7p2qx " -> "K7P2QX"
const esquemaCodigo = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{6}$/, "The code must have 6 letters or numbers.");

const esquemaResponder = esquemaRespuesta.extend({
  orden: z.coerce.number().int().positive(),
});

export function crearRutasCompetencias(bd: BaseDatos): Router {
  const servicio = crearServicioCompetencias(bd);
  const rutas = Router();
  rutas.use(requiereSesion);

  rutas.post("/", async (peticion, respuesta) => {
    const datos = esquemaCrear.parse(peticion.body);
    respuesta.status(201).json(await servicio.crear(usuarioActual(respuesta).id, datos));
  });

  rutas.get("/", async (_peticion, respuesta) => {
    respuesta.json({ competencias: await servicio.listar(usuarioActual(respuesta).id) });
  });

  rutas.get("/:codigo", async (peticion, respuesta) => {
    const codigo = esquemaCodigo.parse(peticion.params.codigo);
    respuesta.json(await servicio.detalle(codigo, usuarioActual(respuesta).id));
  });

  rutas.post("/:codigo/iniciar", async (peticion, respuesta) => {
    const codigo = esquemaCodigo.parse(peticion.params.codigo);
    respuesta.json(await servicio.iniciar(codigo, usuarioActual(respuesta).id));
  });

  rutas.post("/:codigo/responder", async (peticion, respuesta) => {
    const codigo = esquemaCodigo.parse(peticion.params.codigo);
    const { orden, ...entrada } = esquemaResponder.parse(peticion.body);
    respuesta.json(await servicio.responder(codigo, usuarioActual(respuesta).id, orden, entrada));
  });

  return rutas;
}
